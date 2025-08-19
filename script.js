document.addEventListener('DOMContentLoaded', () => {
    // DOM elements
    const transcriptInput = document.getElementById('transcript');
    const summarizeBtn = document.getElementById('summarize-btn');
    const outputSection = document.getElementById('output-section');
    const summaryOutput = document.getElementById('summary-output');
    const copyBtn = document.getElementById('copy-btn');
    const loader = document.getElementById('loader');
    
    // Input option elements
    const voiceInputBtn = document.getElementById('voice-input-btn');
    const fileUploadBtn = document.getElementById('file-upload-btn');
    const fileInput = document.getElementById('file-input');
    const recordingIndicator = document.getElementById('recording-indicator');
    
    // Theme toggle
    const themeToggle = document.getElementById('theme-toggle');
    
    // API configuration
    const apiConfig = {
        endpoint: '/api/summarize' // Our serverless function endpoint
    };
    
    // Speech recognition setup
    let recognition = null;
    let isRecording = false;
    
    // Initialize speech recognition if available
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
        
        recognition.onresult = (event) => {
            const transcript = Array.from(event.results)
                .map(result => result[0].transcript)
                .join(' ');
            
            transcriptInput.value = transcript;
        };
        
        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            stopRecording();
        };
        
        recognition.onend = () => {
            if (isRecording) {
                // If it ended unexpectedly, restart it
                recognition.start();
            }
        };
    }

    // Configure marked.js
    marked.setOptions({
        breaks: true,
        gfm: true,
        highlight: function (code, lang) {
            if (lang && hljs.getLanguage(lang)) {
                return hljs.highlight(code, { language: lang }).value;
            }
            return hljs.highlightAuto(code).value;
        }
    });

    // Initialize theme
    initTheme();

    // Generate summary when button is clicked
    summarizeBtn.addEventListener('click', async () => {
        const transcript = transcriptInput.value.trim();
        
        if (!transcript) {
            alert('Please paste a meeting transcript first.');
            return;
        }
        
        // Show loader
        summarizeBtn.disabled = true;
        loader.style.display = 'flex';
        
        try {
            // Generate summary using AI
            const summary = await generateAISummary(transcript);
            
            // Display the summary
            summaryOutput.innerHTML = marked.parse(summary);
            
            // Show output section
            outputSection.style.display = 'block';
            
            // Scroll to output section
            outputSection.scrollIntoView({ behavior: 'smooth' });
        } catch (error) {
            console.error('Error generating summary:', error);
            alert('Error generating summary: ' + error.message);
        } finally {
            // Hide loader
            loader.style.display = 'none';
            summarizeBtn.disabled = false;
        }
    });

    // Copy summary to clipboard
    copyBtn.addEventListener('click', () => {
        const summaryText = summaryOutput.innerText;
        
        navigator.clipboard.writeText(summaryText)
            .then(() => {
                const originalText = copyBtn.innerHTML;
                copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
                
                setTimeout(() => {
                    copyBtn.innerHTML = originalText;
                }, 2000);
            })
            .catch(err => {
                console.error('Failed to copy: ', err);
                alert('Failed to copy to clipboard. Please try again.');
            });
    });

    // Voice input button
    voiceInputBtn.addEventListener('click', () => {
        if (!recognition) {
            alert('Speech recognition is not supported in your browser. Please try Chrome or Edge.');
            return;
        }
        
        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    });
    
    // Recording indicator click to stop
    recordingIndicator.addEventListener('click', () => {
        if (isRecording) {
            stopRecording();
        }
    });
    
    // File upload button
    fileUploadBtn.addEventListener('click', () => {
        fileInput.click();
    });
    
    // File input change
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const validTypes = [
            'text/plain',
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/msword'
        ];
        const nameLower = file.name.toLowerCase();
        const isValid =
            validTypes.includes(file.type) ||
            nameLower.endsWith('.txt') ||
            nameLower.endsWith('.pdf') ||
            nameLower.endsWith('.docx') ||
            nameLower.endsWith('.doc');
        
        if (!isValid) {
            alert('Unsupported file type. Please upload a .txt, .pdf, or .docx/.doc file.');
            e.target.value = '';
            return;
        }
        
        const fileType = file.type;
        const fileName = file.name;
        
        // Show loading state
        transcriptInput.value = `Loading ${fileName}...`;
        
        if (fileType === 'text/plain' || nameLower.endsWith('.txt')) {
            readTextFile(file);
        } else if (fileType === 'application/pdf' || nameLower.endsWith('.pdf')) {
            readPdfFile(file);
        } else {
            readWordFile(file);
        }
    });
    
    // Theme toggle
    themeToggle.addEventListener('click', () => {
        toggleTheme();
    });

    // Function to initialize theme
    function initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
    }
    
    // Function to toggle theme
    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    }
    
    // Function to start voice recording
    async function startRecording() {
        if (!recognition) {
            alert('Speech recognition is not supported in your browser. Please try Chrome or Edge.');
            return;
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            alert('Microphone access is not supported in this browser.');
            return;
        }

        // Clear previous transcript or keep it if user wants to continue
        if (transcriptInput.value && !confirm('Do you want to replace the current transcript with voice input?')) {
            return;
        }

        try {
            // Get mic stream for waveform visualization
            audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });

            // Prepare Web Audio for waveform
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            analyser = audioContext.createAnalyser();
            analyser.fftSize = 1024;
            const source = audioContext.createMediaStreamSource(audioStream);
            source.connect(analyser);

            // Start speech recognition
            transcriptInput.value = '';
            recognition.start();
            isRecording = true;

            // UI updates
            recordingIndicator.style.display = 'flex';
            voiceInputBtn.innerHTML = '<i class="fas fa-stop"></i> Stop Recording';
            voiceInputBtn.style.backgroundColor = 'var(--danger-color)';
            voiceInputBtn.style.color = 'white';

            // Start timer and waveform
            startTimer();
            startWaveform();
        } catch (err) {
            console.error('Error starting recording:', err);
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                alert('Microphone access denied. Please allow microphone permissions.');
            } else {
                alert('Error accessing microphone: ' + err.message);
            }
        }
    }

    // Function to stop voice recording
    function stopRecording() {
        if (recognition) {
            try { recognition.stop(); } catch (e) {}
        }
        isRecording = false;

        // Stop timer and waveform
        stopTimer();
        stopWaveform();

        // Stop mic stream
        if (audioStream) {
            audioStream.getTracks().forEach(t => t.stop());
            audioStream = null;
        }
        if (audioContext) {
            try { audioContext.close(); } catch (e) {}
            audioContext = null;
        }

        // UI updates
        recordingIndicator.style.display = 'none';
        voiceInputBtn.innerHTML = '<i class="fas fa-microphone"></i> Voice Input';
        voiceInputBtn.style.backgroundColor = '';
        voiceInputBtn.style.color = '';
    }

    function startTimer() {
        elapsedSeconds = 0;
        if (recordingTimerEl) {
            recordingTimerEl.textContent = formatTime(elapsedSeconds);
        }
        clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            elapsedSeconds += 1;
            if (recordingTimerEl) {
                recordingTimerEl.textContent = formatTime(elapsedSeconds);
            }
        }, 1000);
    }

    function stopTimer() {
        clearInterval(timerInterval);
        if (recordingTimerEl) {
            recordingTimerEl.textContent = '00:00';
        }
    }

    function formatTime(total) {
        const m = Math.floor(total / 60).toString().padStart(2, '0');
        const s = (total % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    }

    function startWaveform() {
        if (!waveformCtx || !analyser) return;
        const bufferLength = analyser.fftSize;
        const dataArray = new Uint8Array(bufferLength);
        const { width, height } = waveformCanvas;

        function draw() {
            animationId = requestAnimationFrame(draw);
            analyser.getByteTimeDomainData(dataArray);

            waveformCtx.clearRect(0, 0, width, height);
            waveformCtx.fillStyle = 'rgba(0,0,0,0)';
            waveformCtx.fillRect(0, 0, width, height);

            waveformCtx.lineWidth = 2;
            waveformCtx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--primary-color') || '#4a6fa5';
            waveformCtx.beginPath();

            const sliceWidth = width / bufferLength;
            let x = 0;
            for (let i = 0; i < bufferLength; i++) {
                const v = dataArray[i] / 128.0;
                const y = (v * height) / 2;
                if (i === 0) waveformCtx.moveTo(x, y);
                else waveformCtx.lineTo(x, y);
                x += sliceWidth;
            }
            waveformCtx.lineTo(width, height / 2);
            waveformCtx.stroke();
        }
        cancelAnimationFrame(animationId);
        draw();
    }

    function stopWaveform() {
        cancelAnimationFrame(animationId);
        if (waveformCtx && waveformCanvas) {
            waveformCtx.clearRect(0, 0, waveformCanvas.width, waveformCanvas.height);
        }
    }
    
    // Function to read text file
    function readTextFile(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            transcriptInput.value = e.target.result;
        };
        
        reader.onerror = () => {
            transcriptInput.value = 'Error reading file. Please try again.';
        };
        
        reader.readAsText(file);
    }
    
    // Function to read PDF file
    function readPdfFile(file) {
        // Initialize PDF.js worker if needed
        if (window.pdfjsLib && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
        }
        
        extractPdfText(file);
    }
    
    // Function to extract text from PDF
    function extractPdfText(file) {
        const reader = new FileReader();
        
        reader.onload = async (e) => {
            try {
                const typedArray = new Uint8Array(e.target.result);
                const pdf = await window.pdfjsLib.getDocument(typedArray).promise;
                
                let fullText = '';
                
                // Extract text from each page
                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    const pageText = textContent.items.map(item => item.str).join(' ');
                    fullText += pageText + '\n\n';
                }
                
                transcriptInput.value = fullText;
            } catch (error) {
                console.error('Error extracting PDF text:', error);
                transcriptInput.value = 'Error extracting text from PDF. Please try a different file.';
            }
        };
        
        reader.onerror = () => {
            transcriptInput.value = 'Error reading PDF file. Please try again.';
        };
        
        reader.readAsArrayBuffer(file);
    }
    
    // Function to read Word file
    function readWordFile(file) {
        extractWordText(file);
    }
    
    // Function to extract text from Word document
    function extractWordText(file) {
        const reader = new FileReader();
        
        reader.onload = (e) => {
            try {
                const arrayBuffer = e.target.result;
                
                window.mammoth.extractRawText({ arrayBuffer })
                    .then(result => {
                        transcriptInput.value = result.value;
                    })
                    .catch(error => {
                        console.error('Error extracting Word text:', error);
                        transcriptInput.value = 'Error extracting text from Word document. Please try a different file.';
                    });
            } catch (error) {
                console.error('Error processing Word file:', error);
                transcriptInput.value = 'Error processing Word document. Please try a different file.';
            }
        };
        
        reader.onerror = () => {
            transcriptInput.value = 'Error reading Word file. Please try again.';
        };
        
        reader.readAsArrayBuffer(file);
    }

    // Function to generate meeting summary using AI
    async function generateAISummary(transcript) {
        try {
            // Call our serverless function API
            const response = await fetch(apiConfig.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    transcript: transcript
                })
            });

            if (!response.ok) {
                if (response.status === 401) {
                    throw new Error('API authentication error. Please try again later.');
                } else if (response.status === 503) {
                    throw new Error('The service is currently busy. Please try again in a few moments.');
                } else {
                    const errorData = await response.json();
                    throw new Error(errorData.error || 'Failed to generate summary');
                }
            }

            const data = await response.json();
            
            // Extract the summary from the response
            let summaryText = data.summary || '';
            
            // If the model didn't format the output correctly, we can apply some post-processing
            if (!summaryText.includes('### Meeting Summary') && 
                !summaryText.includes('## Meeting Summary')) {
                
                // Try to extract sections from the raw text
                const sections = extractSectionsFromText(summaryText);
                
                // Format the extracted sections
                return formatSummaryFromSections(sections);
            }
            
            return summaryText;
        } catch (error) {
            console.error('Error calling AI API:', error);
            throw new Error('Failed to generate summary: ' + error.message);
        }
    }

    // Helper function to extract sections from unformatted AI output
    function extractSectionsFromText(text) {
        const sections = {
            meetingSummary: [],
            keyDecisions: [],
            actionItems: [],
            openQuestions: []
        };
        
        // Split text into lines
        const lines = text.split(/\\r?\\n/).filter(line => line.trim());
        
        let currentSection = null;
        
        for (const line of lines) {
            const lowerLine = line.toLowerCase();
            
            // Determine which section we're in
            if (lowerLine.includes('meeting summary') || lowerLine.includes('summary')) {
                currentSection = 'meetingSummary';
                continue;
            } else if (lowerLine.includes('key decision') || lowerLine.includes('decision')) {
                currentSection = 'keyDecisions';
                continue;
            } else if (lowerLine.includes('action item') || lowerLine.includes('task') || lowerLine.includes('to do')) {
                currentSection = 'actionItems';
                continue;
            } else if (lowerLine.includes('open question') || lowerLine.includes('unresolved') || lowerLine.includes('not resolved')) {
                currentSection = 'openQuestions';
                continue;
            }
            
            // If we're in a section and the line starts with a bullet point or number, add it
            if (currentSection && (line.trim().startsWith('-') || line.trim().startsWith('*') || /^\d+\./.test(line.trim()))) {
                // Clean up the line (remove the bullet point or number)
                const cleanedLine = line.trim().replace(/^[-*]\s*/, '').replace(/^\d+\.\s*/, '');
                
                if (cleanedLine) {
                    sections[currentSection].push(cleanedLine);
                }
            }
        }
        
        return sections;
    }

    // Helper function to format summary from extracted sections
    function formatSummaryFromSections(sections) {
        let markdown = '';
        
        // Meeting Summary section
        markdown += '### Meeting Summary\n\n';
        if (sections.meetingSummary.length > 0) {
            for (const topic of sections.meetingSummary) {
                markdown += `- ${topic}\n`;
            }
        } else {
            markdown += '- No clear discussion topics identified.\n';
        }
        
        markdown += '\n';
        
        // Key Decisions section
        markdown += '### Key Decisions\n\n';
        if (sections.keyDecisions.length > 0) {
            for (const decision of sections.keyDecisions) {
                markdown += `- ${decision}\n`;
            }
        } else {
            markdown += '- No clear decisions identified in the transcript.\n';
        }
        
        markdown += '\n';
        
        // Action Items section
        markdown += '### Action Items\n\n';
        if (sections.actionItems.length > 0) {
            for (const item of sections.actionItems) {
                markdown += `- ${item}\n`;
            }
        } else {
            markdown += '- No clear action items identified in the transcript.\n';
        }
        
        markdown += '\n';
        
        // Open Questions section
        markdown += '### Open Questions\n\n';
        if (sections.openQuestions.length > 0) {
            for (const question of sections.openQuestions) {
                markdown += `- ${question}\n`;
            }
        } else {
            markdown += '- No open questions identified in the transcript.\n';
        }
        
        return markdown;
    }
});