/**
 * Telehealth Module - Real-time Video Consultation
 */

const TelehealthModule = {
    currentSession: null,
    localStream: null,
    peerConnection: null,
    configuration: {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' }
        ]
    },

    /**
     * Initialize telehealth module
     */
    init: () => {
        console.log('TelehealthModule initialized');
        
        // Check if browser supports WebRTC
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            console.warn('WebRTC not supported in this browser');
            TelehealthModule.showUnsupportedMessage();
            return;
        }
        
        // Set up event listeners
        TelehealthModule.setupEventListeners();
    },

    /**
     * Setup event listeners
     */
    setupEventListeners: () => {
        // Mute/unmute button
        document.getElementById('muteBtn')?.addEventListener('click', TelehealthModule.toggleMute);
        
        // Video on/off button
        document.getElementById('videoBtn')?.addEventListener('click', TelehealthModule.toggleVideo);
        
        // End session button
        document.getElementById('endSessionBtn')?.addEventListener('click', TelehealthModule.endSession);
        
        // Chat send button
        document.getElementById('sendChatBtn')?.addEventListener('click', TelehealthModule.sendChatMessage);
        
        // Chat input enter key
        document.getElementById('chatInput')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                TelehealthModule.sendChatMessage();
            }
        });
    },

    /**
     * Show unsupported browser message
     */
    showUnsupportedMessage: () => {
        const videoArea = document.querySelector('.video-container');
        if (videoArea) {
            videoArea.innerHTML = `
                <div class="unsupported-message">
                    <i class="fas fa-exclamation-triangle"></i>
                    <h3>Browser Tidak Mendukung Video Call</h3>
                    <p>Silakan gunakan browser modern seperti Chrome, Firefox, atau Edge untuk konsultasi video.</p>
                    <p>Fitur chat tetap dapat digunakan.</p>
                </div>
            `;
        }
    },

    /**
     * Start a new telehealth session
     */
    startSession: async (appointmentId = null) => {
        try {
            // Request camera and microphone permissions
            TelehealthModule.localStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: 'user'
                },
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });
            
            // Display local video
            const localVideo = document.getElementById('localVideo');
            if (localVideo) {
                localVideo.srcObject = TelehealthModule.localStream;
                localVideo.muted = true; // Mute local video to avoid echo
            }
            
            // Create or get session data
            if (appointmentId) {
                const appointment = StorageEngine.findById('appointments', appointmentId);
                if (appointment) {
                    TelehealthModule.currentSession = {
                        id: Utils.generateId('telehealth_'),
                        appointmentId: appointmentId,
                        patientId: appointment.patientId,
                        doctorId: appointment.doctorId,
                        startTime: new Date().toISOString(),
                        status: 'active',
                        type: 'video',
                        chatHistory: []
                    };
                    
                    // Update appointment status
                    StorageEngine.update('appointments', appointmentId, { status: 'active' });
                }
            }
            
            // Initialize WebRTC connection (simulated for now)
            TelehealthModule.initializeWebRTC();
            
            // Show success message
            Utils.showNotification('Sesi telehealth dimulai', 'success');
            
            // Add welcome message to chat
            TelehealthModule.addChatMessage('system', 'Sesi telehealth telah dimulai. Anda sekarang dapat berkomunikasi dengan dokter/pasien.');
            
            return true;
        } catch (error) {
            console.error('Error starting telehealth session:', error);
            
            // Handle specific errors
            if (error.name === 'NotAllowedError') {
                Utils.showNotification('Izin kamera/mikrofon ditolak. Silakan izinkan akses perangkat.', 'error');
            } else if (error.name === 'NotFoundError') {
                Utils.showNotification('Tidak ditemukan kamera/mikrofon yang sesuai.', 'error');
            } else if (error.name === 'NotReadableError') {
                Utils.showNotification('Kamera/mikrofon sedang digunakan oleh aplikasi lain.', 'error');
            } else {
                Utils.showNotification('Gagal mengakses kamera/mikrofon.', 'error');
            }
            
            // Fallback to audio-only or chat-only mode
            TelehealthModule.startAudioOnlySession();
            return false;
        }
    },

    /**
     * Start audio-only session
     */
    startAudioOnlySession: async () => {
        try {
            TelehealthModule.localStream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });
            
            // Show audio-only interface
            const videoArea = document.querySelector('.video-container');
            if (videoArea) {
                videoArea.innerHTML = `
                    <div class="audio-only-mode">
                        <i class="fas fa-microphone-alt" style="font-size: 4rem; color: var(--primary);"></i>
                        <h3>Mode Audio Saja</h3>
                        <p>Kamera tidak tersedia, tetapi mikrofon aktif.</p>
                        <p>Anda masih dapat mendengar dan berbicara dengan dokter/pasien.</p>
                    </div>
                `;
            }
            
            Utils.showNotification('Mode audio diaktifkan', 'info');
            return true;
        } catch (error) {
            console.error('Error starting audio-only session:', error);
            TelehealthModule.startChatOnlySession();
            return false;
        }
    },

    /**
     * Start chat-only session
     */
    startChatOnlySession: () => {
        // Show chat-only interface
        const videoArea = document.querySelector('.video-container');
        if (videoArea) {
            videoArea.innerHTML = `
                <div class="chat-only-mode">
                    <i class="fas fa-comments" style="font-size: 4rem; color: var(--primary);"></i>
                    <h3>Mode Chat Saja</h3>
                    <p>Kamera dan mikrofon tidak tersedia.</p>
                    <p>Anda masih dapat berkomunikasi via chat.</p>
                </div>
            `;
        }
        
        Utils.showNotification('Mode chat diaktifkan', 'info');
        return true;
    },

    /**
     * Initialize WebRTC connection (simulated)
     */
    initializeWebRTC: () => {
        // In a real implementation, this would create RTCPeerConnection
        // For simulation, we'll just set up the UI
        
        console.log('WebRTC connection initialized (simulated)');
        
        // Simulate remote video connection after 2 seconds
        setTimeout(() => {
            const remoteVideo = document.getElementById('remoteVideo');
            if (remoteVideo) {
                // In a real app, this would be the remote stream
                // For simulation, show a placeholder
                remoteVideo.style.background = '#333';
                remoteVideo.innerHTML = `
                    <div style="color: white; text-align: center; padding-top: 50px;">
                        <i class="fas fa-user-md" style="font-size: 3rem;"></i>
                        <p>Koneksi video aktif</p>
                    </div>
                `;
            }
            
            // Add system message
            TelehealthModule.addChatMessage('system', 'Koneksi video telah terhubung.');
        }, 2000);
    },

    /**
     * Toggle mute/unmute audio
     */
    toggleMute: () => {
        if (!TelehealthModule.localStream) return;
        
        const audioTracks = TelehealthModule.localStream.getAudioTracks();
        if (audioTracks.length > 0) {
            const isMuted = !audioTracks[0].enabled;
            audioTracks[0].enabled = isMuted;
            
            const muteBtn = document.getElementById('muteBtn');
            if (muteBtn) {
                if (isMuted) {
                    muteBtn.innerHTML = '<i class="fas fa-microphone"></i> Mute';
                    muteBtn.title = 'Mute mikrofon';
                    Utils.showNotification('Mikrofon dihidupkan', 'info');
                } else {
                    muteBtn.innerHTML = '<i class="fas fa-microphone-slash"></i> Unmute';
                    muteBtn.title = 'Hidupkan mikrofon';
                    Utils.showNotification('Mikrofon dimatikan', 'info');
                }
            }
        }
    },

    /**
     * Toggle video on/off
     */
    toggleVideo: () => {
        if (!TelehealthModule.localStream) return;
        
        const videoTracks = TelehealthModule.localStream.getVideoTracks();
        if (videoTracks.length > 0) {
            const isVideoOn = !videoTracks[0].enabled;
            videoTracks[0].enabled = isVideoOn;
            
            const videoBtn = document.getElementById('videoBtn');
            if (videoBtn) {
                if (isVideoOn) {
                    videoBtn.innerHTML = '<i class="fas fa-video"></i> Matikan Kamera';
                    videoBtn.title = 'Matikan kamera';
                    Utils.showNotification('Kamera dihidupkan', 'info');
                } else {
                    videoBtn.innerHTML = '<i class="fas fa-video-slash"></i> Hidupkan Kamera';
                    videoBtn.title = 'Hidupkan kamera';
                    Utils.showNotification('Kamera dimatikan', 'info');
                }
            }
        }
    },

    /**
     * End current session
     */
    endSession: () => {
        if (!confirm('Apakah Anda yakin ingin mengakhiri sesi telehealth?')) {
            return;
        }
        
        // Stop all media tracks
        if (TelehealthModule.localStream) {
            TelehealthModule.localStream.getTracks().forEach(track => {
                track.stop();
            });
        }
        
        // Close WebRTC connection
        if (TelehealthModule.peerConnection) {
            TelehealthModule.peerConnection.close();
        }
        
        // Update session record
        if (TelehealthModule.currentSession) {
            TelehealthModule.currentSession.status = 'completed';
            TelehealthModule.currentSession.endTime = new Date().toISOString();
            TelehealthModule.currentSession.duration = Math.floor(
                (new Date() - new Date(TelehealthModule.currentSession.startTime)) / 60000
            );
            
            StorageEngine.create('telehealthSessions', TelehealthModule.currentSession);
            
            // Update appointment status
            if (TelehealthModule.currentSession.appointmentId) {
                StorageEngine.update('appointments', TelehealthModule.currentSession.appointmentId, {
                    status: 'completed',
                    completedAt: new Date().toISOString()
                });
            }
        }
        
        // Clear session data
        TelehealthModule.currentSession = null;
        TelehealthModule.localStream = null;
        TelehealthModule.peerConnection = null;
        
        // Show end session message
        TelehealthModule.addChatMessage('system', 'Sesi telehealth telah berakhir.');
        
        // Show success message
        Utils.showNotification('Sesi telehealth berakhir', 'success');
        
        // Redirect after 2 seconds
        setTimeout(() => {
            if (window.location.pathname.includes('admin.html')) {
                AdminDashboard.showModule('telehealth');
            } else {
                ClientDashboard.showModule('telehealth');
            }
        }, 2000);
    },

    /**
     * Send chat message
     */
    sendChatMessage: () => {
        const chatInput = document.getElementById('chatInput');
        const message = chatInput?.value.trim();
        
        if (!message) return;
        
        // Add message to chat
        TelehealthModule.addChatMessage('local', message);
        
        // Save to session history
        if (TelehealthModule.currentSession) {
            TelehealthModule.currentSession.chatHistory.push({
                sender: 'local',
                message: message,
                timestamp: new Date().toISOString()
            });
        }
        
        // Clear input
        if (chatInput) {
            chatInput.value = '';
            chatInput.focus();
        }
        
        // Simulate response after 1-3 seconds
        setTimeout(() => {
            const responses = [
                "Saya mengerti. Bisa dijelaskan lebih detail?",
                "Apakah gejala tersebut sudah berlangsung lama?",
                "Saya akan membuat catatan untuk keluhan Anda.",
                "Disarankan untuk istirahat yang cukup.",
                "Apakah ada alergi terhadap obat tertentu?",
                "Mari kita buat rencana pengobatan untuk Anda."
            ];
            
            const randomResponse = responses[Math.floor(Math.random() * responses.length)];
            TelehealthModule.addChatMessage('remote', randomResponse);
            
            // Save response to session history
            if (TelehealthModule.currentSession) {
                TelehealthModule.currentSession.chatHistory.push({
                    sender: 'remote',
                    message: randomResponse,
                    timestamp: new Date().toISOString()
                });
            }
        }, 1000 + Math.random() * 2000);
    },

    /**
     * Add message to chat display
     */
    addChatMessage: (sender, message) => {
        const chatMessages = document.getElementById('chatMessages');
        if (!chatMessages) return;
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${sender}`;
        
        const timestamp = new Date().toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        let senderName = 'Anda';
        let avatarClass = 'local-avatar';
        
        if (sender === 'remote') {
            senderName = window.location.pathname.includes('admin.html') ? 'Pasien' : 'Dokter';
            avatarClass = 'remote-avatar';
        } else if (sender === 'system') {
            senderName = 'Sistem';
            avatarClass = 'system-avatar';
        }
        
        messageDiv.innerHTML = `
            <div class="message-container">
                <div class="message-avatar ${avatarClass}">
                    ${sender === 'system' ? '<i class="fas fa-info-circle"></i>' : senderName.charAt(0)}
                </div>
                <div class="message-content">
                    <div class="message-header">
                        <strong>${senderName}</strong>
                        <span class="message-time">${timestamp}</span>
                    </div>
                    <div class="message-text">${message}</div>
                </div>
            </div>
        `;
        
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        
        // Add chat styles if not already added
        if (!document.getElementById('chat-styles')) {
            const style = document.createElement('style');
            style.id = 'chat-styles';
            style.textContent = `
                .chat-message {
                    margin-bottom: 1rem;
                    animation: fadeIn 0.3s ease;
                }
                
                .message-container {
                    display: flex;
                    gap: 0.75rem;
                }
                
                .message-avatar {
                    width: 36px;
                    height: 36px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 600;
                    flex-shrink: 0;
                }
                
                .local-avatar {
                    background-color: var(--primary);
                    color: white;
                }
                
                .remote-avatar {
                    background-color: var(--secondary);
                    color: white;
                }
                
                .system-avatar {
                    background-color: var(--gray);
                    color: white;
                }
                
                .message-content {
                    flex: 1;
                    max-width: calc(100% - 50px);
                }
                
                .message-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 0.25rem;
                }
                
                .message-time {
                    font-size: 0.75rem;
                    color: var(--gray);
                }
                
                .message-text {
                    background: white;
                    padding: 0.75rem;
                    border-radius: 12px;
                    border: 1px solid var(--gray-light);
                    word-wrap: break-word;
                }
                
                .chat-message.local .message-text {
                    background-color: #e3f2fd;
                    border-color: #bbdefb;
                }
                
                .chat-message.system .message-text {
                    background-color: #f5f5f5;
                    border-color: #e0e0e0;
                    font-style: italic;
                }
                
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `;
            document.head.appendChild(style);
        }
    },

    /**
     * Share screen
     */
    shareScreen: async () => {
        try {
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    cursor: "always"
                },
                audio: false
            });
            
            // Replace video track with screen share
            const videoTrack = screenStream.getVideoTracks()[0];
            const localVideo = document.getElementById('localVideo');
            
            if (localVideo && localVideo.srcObject) {
                const stream = localVideo.srcObject;
                const oldVideoTrack = stream.getVideoTracks()[0];
                
                if (oldVideoTrack) {
                    stream.removeTrack(oldVideoTrack);
                    oldVideoTrack.stop();
                }
                
                stream.addTrack(videoTrack);
            }
            
            // Handle when user stops sharing
            videoTrack.onended = () => {
                TelehealthModule.stopScreenShare();
            };
            
            Utils.showNotification('Berbagi layar diaktifkan', 'success');
            
        } catch (error) {
            console.error('Error sharing screen:', error);
            if (error.name !== 'NotAllowedError') {
                Utils.showNotification('Gagal berbagi layar', 'error');
            }
        }
    },

    /**
     * Stop screen sharing
     */
    stopScreenShare: async () => {
        try {
            // Get user media again for camera
            const cameraStream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: false
            });
            
            const localVideo = document.getElementById('localVideo');
            if (localVideo && localVideo.srcObject) {
                const stream = localVideo.srcObject;
                const oldVideoTrack = stream.getVideoTracks()[0];
                
                if (oldVideoTrack) {
                    stream.removeTrack(oldVideoTrack);
                    oldVideoTrack.stop();
                }
                
                const newVideoTrack = cameraStream.getVideoTracks()[0];
                stream.addTrack(newVideoTrack);
            }
            
            Utils.showNotification('Berbagi layar dimatikan', 'info');
        } catch (error) {
            console.error('Error stopping screen share:', error);
        }
    },

    /**
     * Record session (simulated)
     */
    startRecording: () => {
        if (!confirm('Rekam sesi konsultasi? Rekaman akan disimpan untuk keperluan medis.')) {
            return;
        }
        
        if (TelehealthModule.currentSession) {
            TelehealthModule.currentSession.isRecording = true;
            TelehealthModule.currentSession.recordingStartTime = new Date().toISOString();
            
            TelehealthModule.addChatMessage('system', '🔴 Rekaman sesi dimulai.');
            Utils.showNotification('Rekaman sesi dimulai', 'success');
        }
    },

    /**
     * Stop recording
     */
    stopRecording: () => {
        if (TelehealthModule.currentSession?.isRecording) {
            TelehealthModule.currentSession.isRecording = false;
            TelehealthModule.currentSession.recordingEndTime = new Date().toISOString();
            
            const duration = Math.floor(
                (new Date(TelehealthModule.currentSession.recordingEndTime) - 
                 new Date(TelehealthModule.currentSession.recordingStartTime)) / 60000
            );
            
            TelehealthModule.addChatMessage('system', `⏹️ Rekaman sesi dihentikan. Durasi: ${duration} menit.`);
            Utils.showNotification('Rekaman sesi dihentikan', 'success');
        }
    },

    /**
     * Generate session summary
     */
    generateSessionSummary: () => {
        if (!TelehealthModule.currentSession) return;
        
        const modal = document.getElementById('modalOverlay');
        const modalBody = modal.querySelector('.modal-body');
        
        const chatHistory = TelehealthModule.currentSession.chatHistory || [];
        const diagnosis = prompt('Masukkan diagnosis atau kesimpulan konsultasi:');
        const prescription = prompt('Masukkan resep atau rekomendasi pengobatan:');
        
        const summary = `
            <div style="max-width: 600px;">
                <h3 style="margin-bottom: 1rem;">Ringkasan Sesi Telehealth</h3>
                
                <div style="background: #f8fafc; padding: 1.5rem; border-radius: var(--border-radius); margin-bottom: 1.5rem;">
                    <p><strong>ID Sesi:</strong> ${TelehealthModule.currentSession.id}</p>
                    <p><strong>Tanggal:</strong> ${Utils.formatDate(TelehealthModule.currentSession.startTime, true)}</p>
                    <p><strong>Durasi:</strong> ${TelehealthModule.currentSession.duration || '0'} menit</p>
                    ${TelehealthModule.currentSession.isRecording ? '<p><strong>Status:</strong> 🔴 Sedang direkam</p>' : ''}
                </div>
                
                ${diagnosis ? `
                    <div style="margin-bottom: 1.5rem;">
                        <h4 style="margin-bottom: 0.5rem;">Diagnosis</h4>
                        <p>${diagnosis}</p>
                    </div>
                ` : ''}
                
                ${prescription ? `
                    <div style="margin-bottom: 1.5rem;">
                        <h4 style="margin-bottom: 0.5rem;">Resep & Rekomendasi</h4>
                        <p>${prescription}</p>
                    </div>
                ` : ''}
                
                ${chatHistory.length > 0 ? `
                    <div style="margin-bottom: 1.5rem;">
                        <h4 style="margin-bottom: 0.5rem;">Riwayat Chat (${chatHistory.length} pesan)</h4>
                        <div style="max-height: 200px; overflow-y: auto; background: white; padding: 1rem; border-radius: var(--border-radius); border: 1px solid var(--gray-light);">
                            ${chatHistory.map(msg => `
                                <div style="margin-bottom: 0.5rem; padding-bottom: 0.5rem; border-bottom: 1px solid #eee;">
                                    <div style="display: flex; justify-content: space-between;">
                                        <strong>${msg.sender === 'local' ? 'Anda' : (msg.sender === 'remote' ? 'Dokter/Pasien' : 'Sistem')}</strong>
                                        <small>${new Date(msg.timestamp).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small>
                                    </div>
                                    <div>${msg.message}</div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                
                <div class="form-actions">
                    <button type="button" class="btn-secondary modal-close">Tutup</button>
                    <button class="btn-primary" onclick="TelehealthModule.saveSessionSummary('${diagnosis}', '${prescription}')">
                        <i class="fas fa-save"></i> Simpan Ringkasan
                    </button>
                    <button class="btn-outline" onclick="TelehealthModule.printSessionSummary()">
                        <i class="fas fa-print"></i> Cetak
                    </button>
                </div>
            </div>
        `;
        
        modalBody.innerHTML = summary;
        modal.classList.remove('hidden');
        
        // Close modal handler
        modal.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        });
    },

    /**
     * Save session summary
     */
    saveSessionSummary: (diagnosis, prescription) => {
        if (!TelehealthModule.currentSession) return;
        
        // Update session with summary
        TelehealthModule.currentSession.diagnosis = diagnosis;
        TelehealthModule.currentSession.prescription = prescription;
        TelehealthModule.currentSession.summaryGeneratedAt = new Date().toISOString();
        
        // Save to medical records
        const user = Utils.getCurrentUser();
        const medicalRecord = {
            id: Utils.generateId('record_'),
            patientId: TelehealthModule.currentSession.patientId,
            doctorId: TelehealthModule.currentSession.doctorId,
            date: new Date().toISOString(),
            type: 'telehealth',
            diagnosis: diagnosis,
            prescription: prescription,
            notes: `Sesi telehealth ${TelehealthModule.currentSession.id}`,
            sessionId: TelehealthModule.currentSession.id,
            createdAt: new Date().toISOString()
        };
        
        StorageEngine.create('medicalRecords', medicalRecord);
        
        // Close modal
        document.getElementById('modalOverlay').classList.add('hidden');
        
        Utils.showNotification('Ringkasan sesi berhasil disimpan', 'success');
    },

    /**
     * Print session summary
     */
    printSessionSummary: () => {
        window.print();
    }
};

// Initialize when script loads
TelehealthModule.init();