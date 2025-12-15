/**
 * Client Dashboard Module
 */

const ClientDashboard = {
    currentModule: 'dashboard',

    /**
     * Initialize client dashboard
     */
    init: () => {
        // Initialize storage engine
        StorageEngine.init();
        
        // Load initial data
        ClientDashboard.loadDashboardData();
        
        // Set up event listeners
        ClientDashboard.setupEventListeners();
        
        console.log('ClientDashboard initialized');
    },

    /**
     * Setup event listeners
     */
    setupEventListeners: () => {
        // Close modal handlers
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('clientModalOverlay').classList.add('hidden');
            });
        });
        
        // Close modal when clicking overlay
        document.getElementById('clientModalOverlay').addEventListener('click', (e) => {
            if (e.target.id === 'clientModalOverlay') {
                e.target.classList.add('hidden');
            }
        });
    },

    /**
     * Show module based on navigation
     */
    showModule: (moduleName) => {
        // Hide all modules
        document.querySelectorAll('.module-container').forEach(module => {
            module.classList.remove('active');
        });
        
        // Show selected module
        const moduleElement = document.getElementById(`${moduleName}-module`);
        if (moduleElement) {
            moduleElement.classList.add('active');
            ClientDashboard.currentModule = moduleName;
            
            // Load module-specific data
            switch (moduleName) {
                case 'dashboard':
                    ClientDashboard.loadDashboardData();
                    break;
                case 'appointments':
                    ClientDashboard.loadClientAppointments();
                    break;
                case 'telehealth':
                    ClientDashboard.loadTelehealthInfo();
                    break;
                case 'pharmacy':
                    ClientDashboard.loadProducts('all');
                    break;
                case 'ai-assistant':
                    ClientDashboard.initAIAssistant();
                    break;
                case 'records':
                    ClientDashboard.loadMedicalRecords();
                    break;
                case 'health':
                    ClientDashboard.loadHealthRecords();
                    break;
                case 'billing':
                    ClientDashboard.loadBilling();
                    break;
            }
        }
    },

    /**
     * Load dashboard data
     */
    loadDashboardData: () => {
        const user = Utils.getCurrentUser();
        
        // Load next appointment
        const appointments = StorageEngine.getAppointments(user.id, 'client');
        const upcomingAppointments = appointments
            .filter(app => app.status === 'scheduled' && new Date(app.date) > new Date())
            .sort((a, b) => new Date(a.date) - new Date(b.date));
        
        if (upcomingAppointments.length > 0) {
            const nextApp = upcomingAppointments[0];
            document.getElementById('nextAppointment').textContent = Utils.formatDate(nextApp.date);
            document.getElementById('appointmentDetail').textContent = 
                `${nextApp.time} - ${nextApp.type}`;
        }
        
        // Load active prescriptions
        const prescriptions = StorageEngine.findAll('prescriptions', { patientId: user.id, status: 'active' });
        document.getElementById('activePrescriptions').textContent = prescriptions.length;
        
        // Load pending bills
        const pendingBills = StorageEngine.getBilling(user.id).filter(bill => bill.status === 'pending');
        const totalPending = pendingBills.reduce((sum, bill) => sum + bill.total, 0);
        document.getElementById('pendingBills').textContent = Utils.formatCurrency(totalPending);
        
        // Load recent activity
        ClientDashboard.loadRecentActivity();
        
        // Load health summary
        ClientDashboard.loadHealthSummary();
    },

    /**
     * Load recent activity
     */
    loadRecentActivity: () => {
        const tbody = document.getElementById('clientActivity');
        if (!tbody) return;
        
        const user = Utils.getCurrentUser();
        const activities = [];
        
        // Get appointments
        const appointments = StorageEngine.getAppointments(user.id, 'client')
            .slice(0, 5)
            .map(app => ({
                date: Utils.formatDate(app.createdAt),
                activity: `Janji ${app.type}`,
                detail: app.reason,
                status: app.status
            }));
        activities.push(...appointments);
        
        // Get prescriptions
        const prescriptions = StorageEngine.findAll('prescriptions', { patientId: user.id })
            .slice(0, 3)
            .map(pres => ({
                date: Utils.formatDate(pres.createdAt),
                activity: 'Resep baru',
                detail: pres.medication,
                status: pres.status
            }));
        activities.push(...prescriptions);
        
        // Sort by date (newest first)
        activities.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        if (activities.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-state">
                        <i class="fas fa-history"></i>
                        <p>Belum ada aktivitas</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = activities.map(activity => `
            <tr>
                <td>${activity.date}</td>
                <td>${activity.activity}</td>
                <td>${activity.detail}</td>
                <td><span class="status-badge ${activity.status === 'completed' ? 'success' : activity.status === 'scheduled' ? 'info' : 'warning'}">${activity.status}</span></td>
            </tr>
        `).join('');
    },

    /**
     * Load health summary
     */
    loadHealthSummary: () => {
        const container = document.getElementById('healthSummary');
        if (!container) return;
        
        const user = Utils.getCurrentUser();
        const healthRecords = StorageEngine.findAll('healthRecords', { userId: user.id });
        
        if (healthRecords.length === 0) {
            container.innerHTML = `
                <p>Data kesehatan Anda akan muncul di sini. Mulailah dengan mencatat pemeriksaan rutin.</p>
                <button class="btn-primary mt-1" onclick="ClientDashboard.addHealthRecord()">
                    <i class="fas fa-plus"></i> Tambah Catatan Kesehatan
                </button>
            `;
            return;
        }
        
        // Get latest record
        const latestRecord = healthRecords.sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        )[0];
        
        container.innerHTML = `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
                <div style="background: #f0f9ff; padding: 1rem; border-radius: var(--border-radius);">
                    <div style="font-size: 0.875rem; color: var(--gray);">Tekanan Darah</div>
                    <div style="font-size: 1.5rem; font-weight: 700;">${latestRecord.bloodPressure || '-'}</div>
                </div>
                <div style="background: #f0f9ff; padding: 1rem; border-radius: var(--border-radius);">
                    <div style="font-size: 0.875rem; color: var(--gray);">Gula Darah</div>
                    <div style="font-size: 1.5rem; font-weight: 700;">${latestRecord.bloodSugar || '-'} mg/dL</div>
                </div>
                <div style="background: #f0f9ff; padding: 1rem; border-radius: var(--border-radius);">
                    <div style="font-size: 0.875rem; color: var(--gray);">Berat Badan</div>
                    <div style="font-size: 1.5rem; font-weight: 700;">${latestRecord.weight || '-'} kg</div>
                </div>
                <div style="background: #f0f9ff; padding: 1rem; border-radius: var(--border-radius);">
                    <div style="font-size: 0.875rem; color: var(--gray);">Tinggi Badan</div>
                    <div style="font-size: 1.5rem; font-weight: 700;">${latestRecord.height || '-'} cm</div>
                </div>
            </div>
            <div style="display: flex; gap: 1rem;">
                <button class="btn-primary" onclick="ClientDashboard.addHealthRecord()">
                    <i class="fas fa-plus"></i> Tambah Catatan
                </button>
                <button class="btn-secondary" onclick="ClientDashboard.viewHealthHistory()">
                    <i class="fas fa-history"></i> Lihat Riwayat
                </button>
            </div>
        `;
        
        // Update health status
        document.getElementById('healthStatus').textContent = 
            latestRecord.overallHealth || 'Baik';
        document.getElementById('healthDetail').textContent = 
            `Terakhir diperiksa: ${Utils.formatDate(latestRecord.date)}`;
    },

    /**
     * Add health record
     */
    addHealthRecord: () => {
        const modal = document.getElementById('clientModalOverlay');
        const modalBody = document.getElementById('clientModalBody');
        const modalTitle = document.getElementById('modalTitle');
        
        modalTitle.textContent = 'Tambah Catatan Kesehatan';
        modalBody.innerHTML = `
            <form id="healthRecordForm">
                <div class="form-group">
                    <label for="recordDate" class="form-label">Tanggal Pemeriksaan</label>
                    <input type="date" id="recordDate" class="form-control" 
                           value="${new Date().toISOString().split('T')[0]}" required>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="bloodPressure" class="form-label">Tekanan Darah</label>
                        <input type="text" id="bloodPressure" class="form-control" placeholder="120/80">
                    </div>
                    <div class="form-group">
                        <label for="bloodSugar" class="form-label">Gula Darah (mg/dL)</label>
                        <input type="number" id="bloodSugar" class="form-control" placeholder="100">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="weight" class="form-label">Berat Badan (kg)</label>
                        <input type="number" id="weight" class="form-control" placeholder="65">
                    </div>
                    <div class="form-group">
                        <label for="height" class="form-label">Tinggi Badan (cm)</label>
                        <input type="number" id="height" class="form-control" placeholder="170">
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="heartRate" class="form-label">Denyut Jantung (bpm)</label>
                    <input type="number" id="heartRate" class="form-control" placeholder="72">
                </div>
                
                <div class="form-group">
                    <label for="notes" class="form-label">Catatan</label>
                    <textarea id="notes" class="form-control" rows="3" placeholder="Gejala atau keluhan..."></textarea>
                </div>
                
                <div class="form-group">
                    <label for="overallHealth" class="form-label">Kondisi Umum</label>
                    <select id="overallHealth" class="form-select">
                        <option value="Sangat Baik">Sangat Baik</option>
                        <option value="Baik" selected>Baik</option>
                        <option value="Cukup">Cukup</option>
                        <option value="Kurang Baik">Kurang Baik</option>
                        <option value="Buruk">Buruk</option>
                    </select>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn-secondary modal-close">Batal</button>
                    <button type="submit" class="btn-primary">Simpan</button>
                </div>
            </form>
        `;
        
        modal.classList.remove('hidden');
        
        // Form submission
        document.getElementById('healthRecordForm').addEventListener('submit', (e) => {
            e.preventDefault();
            
            const user = Utils.getCurrentUser();
            const healthRecord = {
                userId: user.id,
                date: document.getElementById('recordDate').value,
                bloodPressure: document.getElementById('bloodPressure').value,
                bloodSugar: document.getElementById('bloodSugar').value,
                weight: document.getElementById('weight').value,
                height: document.getElementById('height').value,
                heartRate: document.getElementById('heartRate').value,
                notes: document.getElementById('notes').value,
                overallHealth: document.getElementById('overallHealth').value,
                type: 'self_recorded'
            };
            
            StorageEngine.create('healthRecords', healthRecord);
            modal.classList.add('hidden');
            ClientDashboard.loadHealthSummary();
            Utils.showNotification('Catatan kesehatan berhasil disimpan', 'success');
        });
    },

    /**
     * View health history
     */
    viewHealthHistory: () => {
        ClientDashboard.showModule('health');
    },

    /**
     * Load client appointments
     */
    loadClientAppointments: () => {
        const tbody = document.getElementById('clientAppointments');
        if (!tbody) return;
        
        const user = Utils.getCurrentUser();
        const appointments = StorageEngine.getAppointments(user.id, 'client')
            .sort((a, b) => new Date(b.date) - new Date(a.date));
        
        if (appointments.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <i class="fas fa-calendar-times"></i>
                        <p>Belum ada janji temu</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = appointments.map(app => `
            <tr>
                <td>${Utils.formatDate(app.date)}</td>
                <td>${app.time}</td>
                <td>Dr. ${app.doctorId?.replace('user_', '') || 'Umum'}</td>
                <td>${app.type}</td>
                <td><span class="status-badge ${app.status === 'completed' ? 'success' : app.status === 'scheduled' ? 'info' : 'warning'}">${app.status}</span></td>
                <td>
                    ${app.status === 'scheduled' ? `
                        <div class="table-actions">
                            <button class="btn-icon btn-edit" onclick="ClientDashboard.editAppointment('${app.id}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-icon btn-delete" onclick="ClientDashboard.cancelAppointment('${app.id}')">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    ` : '-'}
                </td>
            </tr>
        `).join('');
    },

    /**
     * Book new appointment
     */
    bookAppointment: () => {
        const modal = document.getElementById('clientModalOverlay');
        const modalBody = document.getElementById('clientModalBody');
        const modalTitle = document.getElementById('modalTitle');
        
        modalTitle.textContent = 'Buat Janji Temu Baru';
        modalBody.innerHTML = `
            <form id="bookAppointmentForm">
                <div class="form-group">
                    <label for="appointmentType" class="form-label">Jenis Konsultasi</label>
                    <select id="appointmentType" class="form-select" required>
                        <option value="">Pilih jenis</option>
                        <option value="Telehealth">Telehealth (Online)</option>
                        <option value="Kunjungan">Kunjungan Praktek</option>
                        <option value="Kontrol">Kontrol Rutin</option>
                        <option value="Emergency">Konsultasi Darurat</option>
                    </select>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="appointmentDate" class="form-label">Tanggal</label>
                        <input type="date" id="appointmentDate" class="form-control" 
                               min="${new Date().toISOString().split('T')[0]}" required>
                    </div>
                    <div class="form-group">
                        <label for="appointmentTime" class="form-label">Waktu</label>
                        <select id="appointmentTime" class="form-select" required>
                            <option value="">Pilih waktu</option>
                            <option value="08:00">08:00</option>
                            <option value="09:00">09:00</option>
                            <option value="10:00">10:00</option>
                            <option value="11:00">11:00</option>
                            <option value="13:00">13:00</option>
                            <option value="14:00">14:00</option>
                            <option value="15:00">15:00</option>
                            <option value="16:00">16:00</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="appointmentReason" class="form-label">Alasan Konsultasi</label>
                    <textarea id="appointmentReason" class="form-control" rows="3" placeholder="Jelaskan keluhan atau alasan konsultasi..." required></textarea>
                </div>
                
                <div class="form-group">
                    <label for="appointmentNotes" class="form-label">Catatan Tambahan</label>
                    <textarea id="appointmentNotes" class="form-control" rows="2" placeholder="Informasi tambahan..."></textarea>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn-secondary modal-close">Batal</button>
                    <button type="submit" class="btn-primary">Buat Janji</button>
                </div>
            </form>
        `;
        
        modal.classList.remove('hidden');
        
        // Set default date to tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        document.getElementById('appointmentDate').value = tomorrow.toISOString().split('T')[0];
        
        // Form submission
        document.getElementById('bookAppointmentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            
            const user = Utils.getCurrentUser();
            const appointment = {
                patientId: user.id,
                doctorId: 'user_admin_001', // Default doctor
                date: new Date(document.getElementById('appointmentDate').value).toISOString(),
                time: document.getElementById('appointmentTime').value,
                duration: 30,
                type: document.getElementById('appointmentType').value,
                reason: document.getElementById('appointmentReason').value,
                notes: document.getElementById('appointmentNotes').value,
                status: 'pending',
                createdAt: new Date().toISOString()
            };
            
            StorageEngine.create('appointments', appointment);
            modal.classList.add('hidden');
            ClientDashboard.loadClientAppointments();
            ClientDashboard.loadDashboardData();
            Utils.showNotification('Janji berhasil dibuat. Menunggu konfirmasi dokter.', 'success');
        });
    },

    /**
     * Edit appointment
     */
    editAppointment: (appointmentId) => {
        // Similar to bookAppointment but with existing data
        alert('Fitur edit janji akan tersedia di update berikutnya.');
    },

    /**
     * Cancel appointment
     */
    cancelAppointment: (appointmentId) => {
        if (confirm('Apakah Anda yakin ingin membatalkan janji ini?')) {
            StorageEngine.update('appointments', appointmentId, { status: 'cancelled' });
            ClientDashboard.loadClientAppointments();
            ClientDashboard.loadDashboardData();
            Utils.showNotification('Janji berhasil dibatalkan', 'success');
        }
    },

    /**
     * Load telehealth information
     */
    loadTelehealthInfo: () => {
        const user = Utils.getCurrentUser();
        const appointments = StorageEngine.getAppointments(user.id, 'client');
        
        // Find upcoming telehealth appointment
        const telehealthApp = appointments.find(app => 
            app.type === 'Telehealth' && 
            app.status === 'scheduled' &&
            new Date(app.date) > new Date()
        );
        
        if (telehealthApp) {
            document.getElementById('nextSession').innerHTML = `
                <strong>${Utils.formatDate(telehealthApp.date)} ${telehealthApp.time}</strong><br>
                ${telehealthApp.reason}
            `;
        }
        
        // Count completed sessions
        const completedSessions = appointments.filter(app => 
            app.type === 'Telehealth' && app.status === 'completed'
        ).length;
        document.getElementById('sessionHistoryCount').textContent = completedSessions;
    },

    /**
     * Join telehealth session - TAMBAHKAN FUNCTION INI
     */
    joinTelehealth: () => {
        // Cek apakah ada sesi telehealth yang dijadwalkan
        const user = Utils.getCurrentUser();
        const appointments = StorageEngine.getAppointments(user.id, 'client');
        const telehealthApp = appointments.find(app => 
            app.type === 'Telehealth' && 
            app.status === 'scheduled' &&
            new Date(app.date) > new Date()
        );
        
        if (!telehealthApp) {
            Utils.showNotification('Tidak ada sesi telehealth yang dijadwalkan', 'error');
            return;
        }
        
        // Update status appointment menjadi active
        telehealthApp.status = 'active';
        StorageEngine.update('appointments', telehealthApp.id, { status: 'active' });
        
        // Mulai sesi telehealth
        ClientDashboard.startTelehealthSession(telehealthApp);
    },

    /**
     * Start telehealth - TAMBAHKAN FUNCTION INI
     */
    startTelehealth: () => {
        const modal = document.getElementById('clientModalOverlay');
        const modalBody = document.getElementById('clientModalBody');
        const modalTitle = document.getElementById('modalTitle');
        
        modalTitle.textContent = 'Mulai Konsultasi Telehealth';
        modalBody.innerHTML = `
            <div style="text-align: center; padding: 2rem;">
                <i class="fas fa-video" style="font-size: 4rem; color: var(--primary); margin-bottom: 1rem;"></i>
                <h3 style="margin-bottom: 1rem;">Siap untuk Konsultasi Video?</h3>
                <p style="margin-bottom: 2rem; color: var(--gray);">
                    Pastikan Anda memiliki koneksi internet yang stabil dan perangkat dengan kamera serta mikrofon.
                </p>
                
                <div style="background: #f8fafc; padding: 1.5rem; border-radius: var(--border-radius); margin-bottom: 2rem; text-align: left;">
                    <h4 style="margin-bottom: 0.5rem;">Persiapan Konsultasi:</h4>
                    <ul style="margin: 0; padding-left: 1.5rem;">
                        <li>Periksa koneksi internet</li>
                        <li>Siapkan ruangan yang tenang</li>
                        <li>Persiapkan pertanyaan untuk dokter</li>
                        <li>Siapkan daftar obat yang sedang dikonsumsi</li>
                    </ul>
                </div>
                
                <div style="display: flex; gap: 1rem; justify-content: center;">
                    <button class="btn-secondary modal-close">Nanti</button>
                    <button class="btn-primary" onclick="ClientDashboard.startImmediateTelehealth()">
                        <i class="fas fa-video"></i> Mulai Konsultasi
                    </button>
                </div>
            </div>
        `;
        
        modal.classList.remove('hidden');
    },

    /**
     * Start immediate telehealth session
     */
    startImmediateTelehealth: () => {
        document.getElementById('clientModalOverlay').classList.add('hidden');
        
        // Buat appointment telehealth baru
        const user = Utils.getCurrentUser();
        const appointment = {
            patientId: user.id,
            doctorId: 'user_admin_001', // Default doctor
            date: new Date().toISOString(),
            time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            duration: 30,
            type: 'Telehealth',
            reason: 'Konsultasi langsung',
            notes: 'Sesi telehealth langsung tanpa janji',
            status: 'active',
            createdAt: new Date().toISOString()
        };
        
        const newAppointment = StorageEngine.create('appointments', appointment);
        ClientDashboard.startTelehealthSession(newAppointment);
    },

    /**
     * Start telehealth session with appointment data
     */
    startTelehealthSession: (appointment) => {
        // Show video interface
        const telehealthModule = document.getElementById('telehealth-module');
        const videoSection = telehealthModule.querySelector('[style*="background: #f8fafc"]');
        
        if (videoSection) {
            videoSection.innerHTML = `
                <div style="background: #1a1a1a; border-radius: var(--border-radius); padding: 2rem;">
                    <h3 style="color: white; margin-bottom: 1rem;">Konsultasi Telehealth</h3>
                    <div style="display: grid; grid-template-columns: 1fr 300px; gap: 1rem;">
                        <!-- Video Area -->
                        <div style="background: #333; border-radius: var(--border-radius); padding: 1rem; min-height: 400px;">
                            <div style="color: white; text-align: center; padding-top: 150px;">
                                <i class="fas fa-video" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                                <p>Menghubungkan ke dokter...</p>
                                <div class="loading-spinner" style="margin: 1rem auto;"></div>
                            </div>
                        </div>
                        
                        <!-- Chat Panel -->
                        <div style="background: white; border-radius: var(--border-radius); padding: 1rem;">
                            <h4 style="margin-bottom: 1rem;">Chat dengan Dokter</h4>
                            <div id="telehealthChat" style="height: 300px; overflow-y: auto; margin-bottom: 1rem; border: 1px solid var(--gray-light); border-radius: var(--border-radius); padding: 1rem;">
                                <div class="ai-message ai-response">
                                    <strong>Sistem:</strong> Menghubungkan Anda dengan dokter. Mohon tunggu...
                                </div>
                            </div>
                            <div style="display: flex; gap: 0.5rem;">
                                <input type="text" id="telehealthChatInput" class="form-control" placeholder="Ketik pesan...">
                                <button class="btn-primary" onclick="ClientDashboard.sendTelehealthMessage()">
                                    <i class="fas fa-paper-plane"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    <div style="display: flex; gap: 1rem; justify-content: center; margin-top: 1rem;">
                        <button class="btn-primary" onclick="ClientDashboard.endTelehealthSession('${appointment.id}')">
                            <i class="fas fa-stop"></i> Akhiri Sesi
                        </button>
                        <button class="btn-secondary" onclick="ClientDashboard.toggleMute()">
                            <i class="fas fa-microphone"></i> Mute
                        </button>
                        <button class="btn-secondary" onclick="ClientDashboard.toggleVideo()">
                            <i class="fas fa-video"></i> Matikan Kamera
                        </button>
                    </div>
                </div>
            `;
            
            // Simulate connection
            setTimeout(() => {
                const chat = document.getElementById('telehealthChat');
                const msg = document.createElement('div');
                msg.className = 'ai-message ai-response';
                msg.innerHTML = `<strong>Dr. Smith:</strong> Halo, saya Dr. Smith. Ada yang bisa saya bantu?`;
                chat.appendChild(msg);
                chat.scrollTop = chat.scrollHeight;
                
                // Update video area
                const videoArea = telehealthModule.querySelector('[style*="background: #333"]');
                videoArea.innerHTML = `
                    <div style="color: white; text-align: center; padding: 1rem;">
                        <h4 style="margin-bottom: 1rem;">Konsultasi dengan Dr. Smith</h4>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                            <div style="background: #444; border-radius: var(--border-radius); padding: 2rem;">
                                <i class="fas fa-user" style="font-size: 2rem; margin-bottom: 1rem;"></i>
                                <p>Anda</p>
                            </div>
                            <div style="background: #444; border-radius: var(--border-radius); padding: 2rem;">
                                <i class="fas fa-user-md" style="font-size: 2rem; margin-bottom: 1rem;"></i>
                                <p>Dr. Smith</p>
                            </div>
                        </div>
                    </div>
                `;
            }, 2000);
        }
        
        Utils.showNotification('Memulai sesi telehealth...', 'info');
    },

    /**
     * Send telehealth message
     */
    sendTelehealthMessage: () => {
        const input = document.getElementById('telehealthChatInput');
        const message = input.value.trim();
        const chat = document.getElementById('telehealthChat');
        
        if (!message) return;
        
        // Add user message
        const userMsg = document.createElement('div');
        userMsg.className = 'ai-message user';
        userMsg.innerHTML = `<strong>Anda:</strong> ${message}`;
        chat.appendChild(userMsg);
        
        // Clear input
        input.value = '';
        
        // Scroll to bottom
        chat.scrollTop = chat.scrollHeight;
        
        // Simulate doctor response
        setTimeout(() => {
            const responses = [
                "Saya mengerti keluhan Anda. Bisa dijelaskan lebih detail?",
                "Sudah berapa lama mengalami gejala tersebut?",
                "Apakah ada alergi terhadap obat tertentu?",
                "Saya akan memberikan resep untuk mengatasi keluhan Anda.",
                "Disarankan untuk istirahat yang cukup dan minum air putih."
            ];
            const randomResponse = responses[Math.floor(Math.random() * responses.length)];
            
            const doctorMsg = document.createElement('div');
            doctorMsg.className = 'ai-message ai-response';
            doctorMsg.innerHTML = `<strong>Dr. Smith:</strong> ${randomResponse}`;
            chat.appendChild(doctorMsg);
            
            chat.scrollTop = chat.scrollHeight;
        }, 1000);
    },

    /**
     * Toggle mute
     */
    toggleMute: () => {
        const muteBtn = document.querySelector('[onclick="ClientDashboard.toggleMute()"]');
        if (muteBtn.innerHTML.includes('Mute')) {
            muteBtn.innerHTML = '<i class="fas fa-microphone-slash"></i> Unmute';
            Utils.showNotification('Mikrofon dimatikan', 'info');
        } else {
            muteBtn.innerHTML = '<i class="fas fa-microphone"></i> Mute';
            Utils.showNotification('Mikrofon dihidupkan', 'info');
        }
    },

    /**
     * Toggle video
     */
    toggleVideo: () => {
        const videoBtn = document.querySelector('[onclick="ClientDashboard.toggleVideo()"]');
        if (videoBtn.innerHTML.includes('Matikan')) {
            videoBtn.innerHTML = '<i class="fas fa-video-slash"></i> Hidupkan Kamera';
            Utils.showNotification('Kamera dimatikan', 'info');
        } else {
            videoBtn.innerHTML = '<i class="fas fa-video"></i> Matikan Kamera';
            Utils.showNotification('Kamera dihidupkan', 'info');
        }
    },

    /**
     * End telehealth session
     */
    endTelehealthSession: (appointmentId) => {
        if (confirm('Akhiri sesi konsultasi?')) {
            // Update appointment status
            StorageEngine.update('appointments', appointmentId, { 
                status: 'completed',
                completedAt: new Date().toISOString()
            });
            
            // Reset telehealth module
            ClientDashboard.loadTelehealthInfo();
            
            // Create session record
            const user = Utils.getCurrentUser();
            const session = {
                id: Utils.generateId('session_'),
                patientId: user.id,
                doctorId: 'user_admin_001',
                startTime: new Date(Date.now() - 1800000).toISOString(), // 30 minutes ago
                endTime: new Date().toISOString(),
                duration: 30,
                type: 'video',
                status: 'completed',
                notes: 'Konsultasi umum',
                appointmentId: appointmentId
            };
            
            StorageEngine.create('telehealthSessions', session);
            Utils.showNotification('Sesi telehealth berakhir', 'success');
        }
    },

    /**
     * Load products for pharmacy
     */
    loadProducts: (category = 'all') => {
        const grid = document.getElementById('clientProductsGrid');
        if (!grid) return;
        
        let products = StorageEngine.getShopItems();
        
        // Filter by category
        if (category !== 'all') {
            products = products.filter(product => product.category === category);
        }
        
        if (products.length === 0) {
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <i class="fas fa-pills"></i>
                    <p>Tidak ada produk ditemukan</p>
                </div>
            `;
            return;
        }
        
        grid.innerHTML = products.map(product => `
            <div class="product-card">
                <div class="product-image">
                    <i class="fas fa-pills"></i>
                </div>
                <div class="product-info">
                    <h4>${product.name}</h4>
                    <p class="product-category">${product.category}</p>
                    <p class="product-description">${product.description}</p>
                    <div class="product-footer">
                        <div class="product-price">${Utils.formatCurrency(product.price)}</div>
                        <button class="btn-primary btn-sm" onclick="ClientDashboard.addToCart('${product.id}')">
                            <i class="fas fa-cart-plus"></i> Beli
                        </button>
                    </div>
                    ${product.prescriptionRequired ? 
                        '<span class="prescription-badge"><i class="fas fa-prescription"></i> Butuh Resep</span>' : ''}
                </div>
            </div>
        `).join('');
        
        // Add product card styles if not already added
        if (!document.getElementById('product-styles')) {
            const style = document.createElement('style');
            style.id = 'product-styles';
            style.textContent = `
                .products-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
                    gap: 1.5rem;
                }
                
                .product-card {
                    background: white;
                    border-radius: var(--border-radius);
                    overflow: hidden;
                    box-shadow: var(--box-shadow);
                    transition: var(--transition);
                    border: 1px solid var(--gray-light);
                }
                
                .product-card:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
                }
                
                .product-image {
                    height: 150px;
                    background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                
                .product-image i {
                    font-size: 3rem;
                    color: var(--primary);
                }
                
                .product-info {
                    padding: 1.5rem;
                }
                
                .product-category {
                    color: var(--gray);
                    font-size: 0.875rem;
                    margin-bottom: 0.5rem;
                }
                
                .product-description {
                    font-size: 0.9rem;
                    color: var(--dark);
                    margin-bottom: 1rem;
                    line-height: 1.4;
                }
                
                .product-footer {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                
                .product-price {
                    font-weight: 700;
                    color: var(--primary);
                    font-size: 1.1rem;
                }
                
                .btn-sm {
                    padding: 6px 12px;
                    font-size: 0.875rem;
                }
                
                .prescription-badge {
                    display: inline-block;
                    background-color: #fef3c7;
                    color: #92400e;
                    padding: 4px 8px;
                    border-radius: 4px;
                    font-size: 0.75rem;
                    margin-top: 0.5rem;
                }
            `;
            document.head.appendChild(style);
        }
    },

    /**
     * Add product to cart
     */
    addToCart: (productId) => {
        let cart = JSON.parse(localStorage.getItem('clientCart') || '[]');
        
        // Check if product already in cart
        const existingItem = cart.find(item => item.productId === productId);
        
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({
                productId,
                quantity: 1,
                addedAt: new Date().toISOString()
            });
        }
        
        localStorage.setItem('clientCart', JSON.stringify(cart));
        Utils.showNotification('Produk ditambahkan ke keranjang', 'success');
        
        // Show cart modal if not in pharmacy module
        if (ClientDashboard.currentModule !== 'pharmacy') {
            ClientDashboard.showCart();
        }
    },

    /**
     * Show shopping cart
     */
    showCart: () => {
        const modal = document.getElementById('clientModalOverlay');
        const modalBody = document.getElementById('clientModalBody');
        const modalTitle = document.getElementById('modalTitle');
        
        modalTitle.textContent = 'Keranjang Belanja';
        
        let cart = JSON.parse(localStorage.getItem('clientCart') || '[]');
        
        if (cart.length === 0) {
            modalBody.innerHTML = `
                <div style="text-align: center; padding: 2rem;">
                    <i class="fas fa-shopping-cart" style="font-size: 3rem; color: var(--gray-light); margin-bottom: 1rem;"></i>
                    <p>Keranjang belanja kosong</p>
                    <button class="btn-primary mt-1 modal-close">Tutup</button>
                </div>
            `;
        } else {
            let total = 0;
            const itemsHtml = cart.map(item => {
                const product = StorageEngine.findById('shop', item.productId);
                if (!product) return '';
                
                const subtotal = product.price * item.quantity;
                total += subtotal;
                
                return `
                    <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; border-bottom: 1px solid var(--gray-light);">
                        <div>
                            <strong>${product.name}</strong><br>
                            <small>${Utils.formatCurrency(product.price)} x ${item.quantity}</small>
                        </div>
                        <div style="display: flex; align-items: center; gap: 1rem;">
                            <span>${Utils.formatCurrency(subtotal)}</span>
                            <button class="btn-icon btn-delete" onclick="ClientDashboard.removeFromCart('${item.productId}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
            
            modalBody.innerHTML = `
                <div style="max-height: 400px; overflow-y: auto;">
                    ${itemsHtml}
                </div>
                <div style="padding: 1rem; border-top: 2px solid var(--gray-light);">
                    <div style="display: flex; justify-content: space-between; font-weight: 700; font-size: 1.1rem;">
                        <span>Total:</span>
                        <span>${Utils.formatCurrency(total)}</span>
                    </div>
                </div>
                <div class="form-actions" style="margin-top: 1rem;">
                    <button type="button" class="btn-secondary modal-close">Lanjut Belanja</button>
                    <button type="button" class="btn-primary" onclick="ClientDashboard.checkoutCart()">
                        <i class="fas fa-shopping-cart"></i> Checkout
                    </button>
                </div>
            `;
        }
        
        modal.classList.remove('hidden');
    },

    /**
     * Remove product from cart
     */
    removeFromCart: (productId) => {
        let cart = JSON.parse(localStorage.getItem('clientCart') || '[]');
        cart = cart.filter(item => item.productId !== productId);
        localStorage.setItem('clientCart', JSON.stringify(cart));
        ClientDashboard.showCart();
    },

    /**
     * Checkout cart
     */
    checkoutCart: () => {
        const cart = JSON.parse(localStorage.getItem('clientCart') || '[]');
        
        if (cart.length === 0) {
            Utils.showNotification('Keranjang belanja kosong', 'error');
            return;
        }
        
        // Create order
        const user = Utils.getCurrentUser();
        const order = {
            id: Utils.generateId('order_'),
            patientId: user.id,
            items: cart.map(item => {
                const product = StorageEngine.findById('shop', item.productId);
                return {
                    productId: item.productId,
                    name: product?.name || 'Unknown',
                    price: product?.price || 0,
                    quantity: item.quantity
                };
            }),
            total: cart.reduce((sum, item) => {
                const product = StorageEngine.findById('shop', item.productId);
                return sum + (product?.price || 0) * item.quantity;
            }, 0),
            status: 'pending',
            shippingAddress: '',
            paymentMethod: '',
            createdAt: new Date().toISOString()
        };
        
        // Show checkout form
        const modal = document.getElementById('clientModalOverlay');
        const modalBody = document.getElementById('clientModalBody');
        const modalTitle = document.getElementById('modalTitle');
        
        modalTitle.textContent = 'Checkout';
        modalBody.innerHTML = `
            <form id="checkoutForm">
                <div class="form-group">
                    <label for="shippingAddress" class="form-label">Alamat Pengiriman</label>
                    <textarea id="shippingAddress" class="form-control" rows="3" required></textarea>
                </div>
                
                <div class="form-group">
                    <label for="paymentMethod" class="form-label">Metode Pembayaran</label>
                    <select id="paymentMethod" class="form-select" required>
                        <option value="">Pilih metode</option>
                        <option value="transfer">Transfer Bank</option>
                        <option value="credit_card">Kartu Kredit</option>
                        <option value="e_wallet">E-Wallet</option>
                        <option value="cod">Cash on Delivery</option>
                    </select>
                </div>
                
                <div style="background: #f8fafc; padding: 1rem; border-radius: var(--border-radius); margin-bottom: 1rem;">
                    <h4 style="margin-bottom: 0.5rem;">Ringkasan Pesanan</h4>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span>Subtotal:</span>
                        <span>${Utils.formatCurrency(order.total)}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span>Ongkos Kirim:</span>
                        <span>${Utils.formatCurrency(15000)}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; font-weight: 700; border-top: 1px solid var(--gray-light); padding-top: 0.5rem;">
                        <span>Total:</span>
                        <span>${Utils.formatCurrency(order.total + 15000)}</span>
                    </div>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn-secondary" onclick="ClientDashboard.showCart()">Kembali</button>
                    <button type="submit" class="btn-primary">Buat Pesanan</button>
                </div>
            </form>
        `;
        
        // Form submission
        document.getElementById('checkoutForm').addEventListener('submit', (e) => {
            e.preventDefault();
            
            order.shippingAddress = document.getElementById('shippingAddress').value;
            order.paymentMethod = document.getElementById('paymentMethod').value;
            order.total += 15000; // Add shipping
            
            // Save order
            const orders = JSON.parse(localStorage.getItem('clientOrders') || '[]');
            orders.push(order);
            localStorage.setItem('clientOrders', JSON.stringify(orders));
            
            // Clear cart
            localStorage.setItem('clientCart', '[]');
            
            // Close modal
            modal.classList.add('hidden');
            
            // Show success
            Utils.showNotification(`Pesanan #${order.id} berhasil dibuat! Total: ${Utils.formatCurrency(order.total)}`, 'success');
            
            // Show payment instructions
            setTimeout(() => {
                alert(`Pesanan Anda berhasil dibuat!\n\nNo. Pesanan: ${order.id}\nTotal: ${Utils.formatCurrency(order.total)}\nMetode: ${order.paymentMethod}\n\nInstruksi pembayaran akan dikirim ke email Anda.`);
            }, 500);
        });
    },

    /**
     * Initialize AI Assistant for client
     */
    initAIAssistant: () => {
        const module = document.getElementById('ai-assistant-module');
        if (!module) return;
        
        // AI Assistant UI is already in the HTML
        // Just make sure chat is initialized
        const chat = document.getElementById('clientAIChat');
        if (chat.children.length === 1) {
            // Already initialized
            return;
        }
    },

    /**
     * Send message to AI assistant
     */
    sendAIMessage: () => {
        const input = document.getElementById('clientAIInput');
        const message = input.value.trim();
        const chat = document.getElementById('clientAIChat');
        
        if (!message) return;
        
        // Add user message
        const userMsg = document.createElement('div');
        userMsg.className = 'ai-message user';
        userMsg.innerHTML = `<strong>Anda:</strong> ${message}`;
        chat.appendChild(userMsg);
        
        // Clear input
        input.value = '';
        
        // Scroll to bottom
        chat.scrollTop = chat.scrollHeight;
        
        // Simulate AI thinking
        setTimeout(() => {
            const aiResponse = ClientDashboard.generateAIResponse(message);
            const aiMsg = document.createElement('div');
            aiMsg.className = 'ai-message ai-response';
            aiMsg.innerHTML = `<strong>Asisten AI:</strong> ${aiResponse}`;
            chat.appendChild(aiMsg);
            
            // Scroll to bottom
            chat.scrollTop = chat.scrollHeight;
        }, 1000);
    },

    /**
     * Generate AI response for client
     */
    generateAIResponse: (message) => {
        const lowerMessage = message.toLowerCase();
        
        if (lowerMessage.includes('gejala') || lowerMessage.includes('sakit')) {
            const responses = [
                "Berdasarkan gejala yang Anda sebutkan, saya menyarankan untuk mengonsumsi obat penurun panas jika demam, istirahat yang cukup, dan minum air putih yang banyak. Jika gejala berlanjut lebih dari 3 hari, segera konsultasi ke dokter.",
                "Gejala yang Anda alami mungkin disebabkan oleh infeksi virus. Disarankan istirahat, konsumsi makanan bergizi, dan pantau suhu tubuh. Hindari aktivitas berat.",
                "Untuk gejala ringan, Anda bisa mencoba pengobatan rumahan seperti berkumur air garam untuk sakit tenggorokan atau kompres hangat untuk nyeri otot. Jika tidak membaik, konsultasikan ke dokter."
            ];
            return responses[Math.floor(Math.random() * responses.length)];
        } else if (lowerMessage.includes('obat') || lowerMessage.includes('paracetamol') || lowerMessage.includes('antibiotik')) {
            return "Informasi obat: Paracetamol untuk demam dan nyeri, dosis dewasa 500-1000mg setiap 4-6 jam. Antibiotik hanya untuk infeksi bakteri dan harus dengan resep dokter. Jangan mengonsumsi antibiotik tanpa resep karena bisa menyebabkan resistensi.";
        } else if (lowerMessage.includes('dokter') || lowerMessage.includes('janji')) {
            return "Anda bisa membuat janji dengan dokter melalui menu 'Janji Temu'. Pilih jenis konsultasi (Telehealth atau kunjungan), tanggal, dan waktu yang tersedia. Untuk konsultasi darurat, pilih jenis 'Emergency'.";
        } else if (lowerMessage.includes('telehealth') || lowerMessage.includes('video')) {
            return "Konsultasi telehealth memungkinkan Anda berkonsultasi dengan dokter melalui video call. Pastikan koneksi internet stabil, gunakan perangkat dengan kamera dan mikrofon. Sesi telehealth aman dan terenkripsi.";
        } else if (lowerMessage.includes('resep') || lowerMessage.includes('beli obat')) {
            return "Untuk membeli obat resep, Anda perlu upload resep dari dokter di menu 'Resep Saya'. Untuk obat bebas, langsung beli di menu 'Belanja Obat'. Pengiriman biasanya 1-3 hari kerja.";
        } else {
            const responses = [
                "Saya memahami pertanyaan Anda. Untuk informasi medis yang akurat, disarankan konsultasi langsung dengan dokter melalui platform kami.",
                "Sebagai asisten AI, saya memberikan informasi kesehatan umum. Untuk diagnosis spesifik, silakan buat janji dengan dokter.",
                "Pertanyaan Anda telah dicatat. Anda juga bisa mencari informasi di menu 'Informasi Kesehatan' atau konsultasi langsung dengan dokter.",
                "Saya sedang belajar untuk memberikan jawaban yang lebih spesifik. Untuk saat ini, silakan gunakan fitur 'Pengecek Gejala' atau konsultasi dengan dokter."
            ];
            return responses[Math.floor(Math.random() * responses.length)];
        }
    },

    /**
     * Open symptom checker
     */
    openSymptomChecker: () => {
        ClientDashboard.showModule('ai-assistant');
        
        // Auto-focus and add sample question
        const input = document.getElementById('clientAIInput');
        input.value = "Saya mengalami demam dan batuk sudah 2 hari, apa yang harus saya lakukan?";
        
        // Trigger send after a delay
        setTimeout(() => {
            ClientDashboard.sendAIMessage();
        }, 500);
    },

    /**
     * Open health tips
     */
    openHealthTips: () => {
        const modal = document.getElementById('clientModalOverlay');
        const modalBody = document.getElementById('clientModalBody');
        const modalTitle = document.getElementById('modalTitle');
        
        modalTitle.textContent = 'Tips Kesehatan Harian';
        modalBody.innerHTML = `
            <div style="max-height: 400px; overflow-y: auto; padding-right: 10px;">
                <div style="background: #f0f9ff; padding: 1rem; border-radius: var(--border-radius); margin-bottom: 1rem;">
                    <h4 style="color: var(--primary); margin-bottom: 0.5rem;">💧 Hidrasi</h4>
                    <p>Minum 8 gelas air per hari. Dehidrasi ringan bisa menyebabkan sakit kepala dan kelelahan.</p>
                </div>
                
                <div style="background: #f0f9ff; padding: 1rem; border-radius: var(--border-radius); margin-bottom: 1rem;">
                    <h4 style="color: var(--primary); margin-bottom: 0.5rem;">🏃 Aktivitas Fisik</h4>
                    <p>30 menit olahraga ringan setiap hari: jalan cepat, bersepeda, atau yoga di rumah.</p>
                </div>
                
                <div style="background: #f0f9ff; padding: 1rem; border-radius: var(--border-radius); margin-bottom: 1rem;">
                    <h4 style="color: var(--primary); margin-bottom: 0.5rem;">🥗 Pola Makan</h4>
                    <p>Perbanyak sayur dan buah, kurangi gula dan garam. Makan teratur 3 kali sehari dengan porsi seimbang.</p>
                </div>
                
                <div style="background: #f0f9ff; padding: 1rem; border-radius: var(--border-radius); margin-bottom: 1rem;">
                    <h4 style="color: var(--primary); margin-bottom: 0.5rem;">😴 Tidur Berkualitas</h4>
                    <p>Tidur 7-8 jam per malam. Hindari screen time 1 jam sebelum tidur dan ciptakan lingkungan tidur yang nyaman.</p>
                </div>
                
                <div style="background: #f0f9ff; padding: 1rem; border-radius: var(--border-radius); margin-bottom: 1rem;">
                    <h4 style="color: var(--primary); margin-bottom: 0.5rem;">😌 Manajemen Stres</h4>
                    <p>Latihan pernapasan dalam, meditasi 10 menit sehari, dan luangkan waktu untuk hobi yang menyenangkan.</p>
                </div>
                
                <div style="background: #f0f9ff; padding: 1rem; border-radius: var(--border-radius); margin-bottom: 1rem;">
                    <h4 style="color: var(--primary); margin-bottom: 0.5rem;">🩺 Pemeriksaan Rutin</h4>
                    <p>Cek tekanan darah mingguan, cek gula darah bulanan jika berisiko diabetes, dan medical check-up tahunan.</p>
                </div>
            </div>
            
            <div class="form-actions" style="margin-top: 1rem;">
                <button type="button" class="btn-primary modal-close">Tutup</button>
            </div>
        `;
        
        modal.classList.remove('hidden');
    },

    /**
     * Open medication reminder
     */
    openMedicationReminder: () => {
        const modal = document.getElementById('clientModalOverlay');
        const modalBody = document.getElementById('clientModalBody');
        const modalTitle = document.getElementById('modalTitle');
        
        modalTitle.textContent = 'Atur Pengingat Obat';
        modalBody.innerHTML = `
            <form id="reminderForm">
                <div class="form-group">
                    <label for="medicationName" class="form-label">Nama Obat</label>
                    <input type="text" id="medicationName" class="form-control" placeholder="Contoh: Paracetamol 500mg" required>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="reminderTime" class="form-label">Waktu</label>
                        <select id="reminderTime" class="form-select" required multiple style="height: 120px;">
                            <option value="08:00">Pagi (08:00)</option>
                            <option value="12:00">Siang (12:00)</option>
                            <option value="16:00">Sore (16:00)</option>
                            <option value="20:00">Malam (20:00)</option>
                            <option value="06:00">Subuh (06:00)</option>
                            <option value="14:00">14:00</option>
                            <option value="22:00">22:00</option>
                        </select>
                        <small style="color: var(--gray);">Tahan Ctrl untuk memilih multiple waktu</small>
                    </div>
                    
                    <div class="form-group">
                        <label for="reminderDays" class="form-label">Hari</label>
                        <select id="reminderDays" class="form-select" required multiple style="height: 120px;">
                            <option value="senin">Senin</option>
                            <option value="selasa">Selasa</option>
                            <option value="rabu">Rabu</option>
                            <option value="kamis">Kamis</option>
                            <option value="jumat">Jumat</option>
                            <option value="sabtu">Sabtu</option>
                            <option value="minggu">Minggu</option>
                            <option value="everyday">Setiap Hari</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="reminderNotes" class="form-label">Catatan</label>
                    <textarea id="reminderNotes" class="form-control" rows="2" placeholder="Contoh: Setelah makan, 1 tablet"></textarea>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn-secondary modal-close">Batal</button>
                    <button type="submit" class="btn-primary">Atur Pengingat</button>
                </div>
            </form>
        `;
        
        modal.classList.remove('hidden');
        
        // Form submission
        document.getElementById('reminderForm').addEventListener('submit', (e) => {
            e.preventDefault();
            
            const medicationName = document.getElementById('medicationName').value;
            const times = Array.from(document.getElementById('reminderTime').selectedOptions).map(o => o.value);
            const days = Array.from(document.getElementById('reminderDays').selectedOptions).map(o => o.value);
            const notes = document.getElementById('reminderNotes').value;
            
            const user = Utils.getCurrentUser();
            const reminder = {
                id: Utils.generateId('reminder_'),
                userId: user.id,
                type: 'medication',
                medicationName,
                times,
                days,
                notes,
                isActive: true,
                createdAt: new Date().toISOString()
            };
            
            // Save reminder
            const reminders = JSON.parse(localStorage.getItem('reminders') || '[]');
            reminders.push(reminder);
            localStorage.setItem('reminders', JSON.stringify(reminders));
            
            modal.classList.add('hidden');
            Utils.showNotification(`Pengingat obat "${medicationName}" berhasil diatur`, 'success');
            
            // Show notification about browser permissions
            setTimeout(() => {
                alert('Pengingat akan aktif di browser Anda. Pastikan Anda mengizinkan notifikasi dari website ini. Untuk pengingat yang lebih andal, unduh aplikasi mobile MediAI (tersedia di App Store dan Play Store).');
            }, 500);
        });
    },

    /**
     * Load medical records
     */
    loadMedicalRecords: () => {
        // Implementation similar to other modules
        // For brevity, showing a simplified version
        const module = document.getElementById('records-module');
        if (!module) return;
        
        module.innerHTML = `
            <div class="form-section">
                <h3 class="form-section-title">Rekam Medis Saya</h3>
                <p style="margin-bottom: 1.5rem;">Dokumen medis, hasil lab, dan catatan kesehatan Anda.</p>
                
                <div class="dashboard-grid" style="margin-bottom: 2rem;">
                    <div class="dashboard-card" onclick="ClientDashboard.viewMedicalRecords()" style="cursor: pointer;">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Catatan Medis</h3>
                            <div class="dashboard-card-icon primary">
                                <i class="fas fa-file-medical"></i>
                            </div>
                        </div>
                        <p>Riwayat konsultasi dan diagnosis</p>
                    </div>
                    
                    <div class="dashboard-card" onclick="ClientDashboard.viewLabResults()" style="cursor: pointer;">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Hasil Lab</h3>
                            <div class="dashboard-card-icon success">
                                <i class="fas fa-flask"></i>
                            </div>
                        </div>
                        <p>Hasil pemeriksaan laboratorium</p>
                    </div>
                    
                    <div class="dashboard-card" onclick="ClientDashboard.viewPrescriptions()" style="cursor: pointer;">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Resep Obat</h3>
                            <div class="dashboard-card-icon warning">
                                <i class="fas fa-prescription"></i>
                            </div>
                        </div>
                        <p>Resep dan instruksi pengobatan</p>
                    </div>
                </div>
                
                <div style="background: white; border-radius: var(--border-radius); padding: 2rem; box-shadow: var(--box-shadow);">
                    <h4 style="margin-bottom: 1rem;">Dokumen Terbaru</h4>
                    <div id="recentDocuments" class="empty-state">
                        <i class="fas fa-folder-open"></i>
                        <p>Belum ada dokumen medis</p>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * View medical records
     */
    viewMedicalRecords: () => {
        alert('Fitur lihat catatan medis akan tersedia di update berikutnya.');
    },

    /**
     * View lab results
     */
    viewLabResults: () => {
        alert('Fitur lihat hasil lab akan tersedia di update berikutnya.');
    },

    /**
     * View prescriptions
     */
    viewPrescriptions: () => {
        alert('Fitur lihat resep akan tersedia di update berikutnya.');
    },

    /**
     * Load health records
     */
    loadHealthRecords: () => {
        // Implementation similar to other modules
        // For brevity, showing a placeholder
        const module = document.getElementById('health-module');
        if (!module) return;
        
        module.innerHTML = `
            <div class="form-section">
                <h3 class="form-section-title">Catatan Kesehatan Saya</h3>
                <p>Pantau dan kelola data kesehatan pribadi Anda.</p>
                
                ${document.getElementById('healthSummary').innerHTML}
                
                <div class="table-container mt-2">
                    <div class="table-header">
                        <h3 class="table-title">Riwayat Pencatatan</h3>
                        <button class="btn-primary" onclick="ClientDashboard.addHealthRecord()">
                            <i class="fas fa-plus"></i> Tambah
                        </button>
                    </div>
                    <div class="table-responsive">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Tanggal</th>
                                    <th>Tekanan Darah</th>
                                    <th>Gula Darah</th>
                                    <th>Berat Badan</th>
                                    <th>Denyut Jantung</th>
                                    <th>Kondisi</th>
                                </tr>
                            </thead>
                            <tbody id="healthHistory">
                                <!-- Dynamic content -->
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
        
        // Load health history
        ClientDashboard.loadHealthHistory();
    },

    /**
     * Load health history
     */
    loadHealthHistory: () => {
        const tbody = document.getElementById('healthHistory');
        if (!tbody) return;
        
        const user = Utils.getCurrentUser();
        const records = StorageEngine.findAll('healthRecords', { userId: user.id })
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 10);
        
        if (records.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <i class="fas fa-heartbeat"></i>
                        <p>Belum ada catatan kesehatan</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = records.map(record => `
            <tr>
                <td>${Utils.formatDate(record.date)}</td>
                <td>${record.bloodPressure || '-'}</td>
                <td>${record.bloodSugar ? record.bloodSugar + ' mg/dL' : '-'}</td>
                <td>${record.weight ? record.weight + ' kg' : '-'}</td>
                <td>${record.heartRate ? record.heartRate + ' bpm' : '-'}</td>
                <td>${record.overallHealth || '-'}</td>
            </tr>
        `).join('');
    },

    /**
     * Load billing information
     */
    loadBilling: () => {
        // Implementation similar to other modules
        // For brevity, showing a placeholder
        const module = document.getElementById('billing-module');
        if (!module) return;
        
        module.innerHTML = `
            <div class="form-section">
                <h3 class="form-section-title">Tagihan dan Pembayaran</h3>
                
                <div class="dashboard-grid" style="margin-bottom: 2rem;">
                    <div class="dashboard-card">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Tagihan Tertunda</h3>
                            <div class="dashboard-card-icon warning">
                                <i class="fas fa-clock"></i>
                            </div>
                        </div>
                        <div class="dashboard-card-value" id="pendingBillsCount">0</div>
                        <div class="dashboard-card-change">Butuh perhatian</div>
                    </div>
                    
                    <div class="dashboard-card">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Total Dibayar</h3>
                            <div class="dashboard-card-icon success">
                                <i class="fas fa-check-circle"></i>
                            </div>
                        </div>
                        <div class="dashboard-card-value" id="totalPaid">Rp 0</div>
                        <div class="dashboard-card-change">Tahun ini</div>
                    </div>
                    
                    <div class="dashboard-card">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Tagihan Mendatang</h3>
                            <div class="dashboard-card-icon primary">
                                <i class="fas fa-calendar"></i>
                            </div>
                        </div>
                        <div class="dashboard-card-value" id="upcomingBills">0</div>
                        <div class="dashboard-card-change">30 hari ke depan</div>
                    </div>
                </div>
                
                <div class="table-container">
                    <div class="table-header">
                        <h3 class="table-title">Riwayat Tagihan</h3>
                        <button class="btn-outline">Ekspor</button>
                    </div>
                    <div class="table-responsive">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>No. Tagihan</th>
                                    <th>Tanggal</th>
                                    <th>Deskripsi</th>
                                    <th>Jumlah</th>
                                    <th>Status</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody id="billingHistory">
                                <tr>
                                    <td colspan="6" class="empty-state">
                                        <i class="fas fa-file-invoice"></i>
                                        <p>Belum ada riwayat tagihan</p>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
    }
};

// Initialize when script loads
ClientDashboard.init();