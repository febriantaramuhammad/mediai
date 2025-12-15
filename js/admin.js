/**
 * Admin Dashboard Module
 */

const AdminDashboard = {
    currentModule: 'dashboard',
    currentPatientId: null,

    /**
     * Initialize admin dashboard
     */
    init: () => {
        // Initialize storage engine
        StorageEngine.init();
        
        // Load initial data
        AdminDashboard.loadDashboardStats();
        AdminDashboard.loadRecentActivity();
        AdminDashboard.loadUpcomingAppointments();
        
        // Load patients if module is active
        if (AdminDashboard.currentModule === 'patients') {
            AdminDashboard.loadPatients();
        }
        
        // Set up event listeners
        AdminDashboard.setupEventListeners();
        
        console.log('AdminDashboard initialized');
    },

    /**
     * Setup event listeners
     */
    setupEventListeners: () => {
        // New appointment button
        document.getElementById('newAppointmentBtn')?.addEventListener('click', () => {
            AdminDashboard.showAppointmentModal();
        });
        
        // Add patient button
        document.getElementById('addPatientBtn')?.addEventListener('click', () => {
            AdminDashboard.showPatientModal();
        });
        
        // Start telehealth session
        document.getElementById('startSessionBtn')?.addEventListener('click', () => {
            AdminDashboard.startTelehealthSession();
        });
        
        // Search patients
        const searchPatients = document.getElementById('searchPatients');
        if (searchPatients) {
            searchPatients.addEventListener('input', Utils.debounce(() => {
                AdminDashboard.searchPatients(searchPatients.value);
            }, 300));
        }
        
        // Product category filters
        document.querySelectorAll('[data-category]').forEach(btn => {
            btn.addEventListener('click', function() {
                document.querySelectorAll('[data-category]').forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                AdminDashboard.loadProducts(this.dataset.category);
            });
        });
        
        // Checkout button
        document.getElementById('checkoutBtn')?.addEventListener('click', () => {
            AdminDashboard.processCheckout();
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
            AdminDashboard.currentModule = moduleName;
            
            // Load module-specific data
            switch (moduleName) {
                case 'dashboard':
                    AdminDashboard.loadDashboardStats();
                    AdminDashboard.loadRecentActivity();
                    AdminDashboard.loadUpcomingAppointments();
                    break;
                case 'patients':
                    AdminDashboard.loadPatients();
                    break;
                case 'appointments':
                    AdminDashboard.loadAppointments();
                    break;
                case 'telehealth':
                    AdminDashboard.loadTelehealthSessions();
                    break;
                case 'telemedicine':
                    AdminDashboard.loadProducts('all');
                    AdminDashboard.loadShoppingCart();
                    break;
                case 'billing':
                    AdminDashboard.loadBilling();
                    break;
                case 'templates':
                    AdminDashboard.loadTemplates();
                    break;
                case 'ai-assistant':
                    AdminDashboard.initAIAssistant();
                    break;
            }
        }
    },

    /**
     * Load dashboard statistics
     */
    loadDashboardStats: () => {
        // Total patients
        const patients = StorageEngine.findAll('patients');
        document.getElementById('totalPatients').textContent = patients.length;
        
        // Today's appointments
        const today = new Date().toISOString().split('T')[0];
        const appointments = StorageEngine.findAll('appointments');
        const todayAppointments = appointments.filter(app => 
            app.date.split('T')[0] === today && app.status === 'scheduled'
        );
        document.getElementById('todayAppointments').textContent = todayAppointments.length;
        
        // Monthly revenue
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        
        const payments = StorageEngine.findAll('payments');
        const monthlyPayments = payments.filter(payment => {
            const paymentDate = new Date(payment.createdAt);
            return paymentDate.getMonth() === currentMonth && 
                   paymentDate.getFullYear() === currentYear;
        });
        
        const monthlyRevenue = monthlyPayments.reduce((sum, payment) => sum + (payment.amount || 0), 0);
        document.getElementById('monthlyRevenue').textContent = Utils.formatCurrency(monthlyRevenue);
        
        // Active telehealth sessions
        const activeSessions = StorageEngine.getActiveSessions();
        document.getElementById('activeSessions').textContent = activeSessions.length;
    },

    /**
     * Load recent activity - TAMBAHKAN FUNCTION INI
     */
    loadRecentActivity: () => {
        const tbody = document.getElementById('recentActivity');
        if (!tbody) return;
        
        // Get recent activities from various collections
        const recentItems = [];
        
        // Get recent appointments
        const recentAppointments = StorageEngine.findAll('appointments')
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 5);
        
        recentAppointments.forEach(app => {
            const patient = StorageEngine.findById('patients', app.patientId);
            recentItems.push({
                time: Utils.formatDate(app.createdAt, true),
                activity: `Janji ${app.type}`,
                patient: patient?.fullName || 'N/A',
                status: app.status,
                type: 'appointment',
                id: app.id
            });
        });
        
        // Get recent payments
        const recentPayments = StorageEngine.findAll('payments')
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 3);
        
        recentPayments.forEach(payment => {
            const patient = StorageEngine.findById('patients', payment.patientId);
            recentItems.push({
                time: Utils.formatDate(payment.createdAt, true),
                activity: 'Pembayaran',
                patient: patient?.fullName || 'N/A',
                status: 'completed',
                type: 'payment',
                id: payment.id
            });
        });
        
        // Sort by time and limit to 8 items
        recentItems.sort((a, b) => new Date(b.time) - new Date(a.time));
        recentItems.splice(8);
        
        // Render table rows
        tbody.innerHTML = recentItems.map(item => `
            <tr>
                <td>${item.time}</td>
                <td>${item.activity}</td>
                <td>${item.patient}</td>
                <td><span class="status-badge ${item.status === 'completed' ? 'success' : item.status === 'scheduled' ? 'info' : 'warning'}">${item.status}</span></td>
                <td>
                    <button class="btn-icon btn-view" onclick="AdminDashboard.viewItem('${item.type}', '${item.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    },

    /**
     * Load upcoming appointments - TAMBAHKAN FUNCTION INI
     */
    loadUpcomingAppointments: () => {
        const tbody = document.getElementById('upcomingAppointments');
        if (!tbody) return;
        
        const now = new Date();
        const upcoming = StorageEngine.findAll('appointments')
            .filter(app => {
                const appDate = new Date(app.date);
                return appDate > now && app.status === 'scheduled';
            })
            .sort((a, b) => new Date(a.date) - new Date(b.date))
            .slice(0, 10);
        
        if (upcoming.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <i class="fas fa-calendar-times"></i>
                        <p>Tidak ada janji mendatang</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = upcoming.map(app => {
            const patient = StorageEngine.findById('patients', app.patientId);
            return `
                <tr>
                    <td>${Utils.formatDate(app.date)}</td>
                    <td>${app.time}</td>
                    <td>${patient?.fullName || 'N/A'}</td>
                    <td>${app.type}</td>
                    <td><span class="status-badge info">${app.status}</span></td>
                    <td>
                        <div class="table-actions">
                            <button class="btn-icon btn-edit" onclick="AdminDashboard.editAppointment('${app.id}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-icon btn-delete" onclick="AdminDashboard.deleteAppointment('${app.id}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    },

    /**
     * View item details - TAMBAHKAN FUNCTION INI
     */
    viewItem: (type, id) => {
        switch (type) {
            case 'appointment':
                const appointment = StorageEngine.findById('appointments', id);
                if (appointment) {
                    alert(`Detail Janji:\n\nStatus: ${appointment.status}\nTanggal: ${Utils.formatDate(appointment.date)}\nWaktu: ${appointment.time}\nDurasi: ${appointment.duration} menit\nJenis: ${appointment.type}`);
                }
                break;
            case 'payment':
                const payment = StorageEngine.findById('payments', id);
                if (payment) {
                    alert(`Detail Pembayaran:\n\nJumlah: ${Utils.formatCurrency(payment.amount)}\nStatus: ${payment.status}\nMetode: ${payment.method || 'N/A'}`);
                }
                break;
        }
    },

    /**
     * Load patients
     */
    loadPatients: (searchTerm = '') => {
        const tbody = document.getElementById('patientsTable');
        if (!tbody) return;
        
        let patients = StorageEngine.findAll('patients');
        
        // Apply search filter
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            patients = patients.filter(patient => 
                patient.fullName.toLowerCase().includes(term) ||
                patient.email.toLowerCase().includes(term) ||
                patient.phone.includes(searchTerm)
            );
        }
        
        if (patients.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="empty-state">
                        <i class="fas fa-user-times"></i>
                        <p>Tidak ada pasien ditemukan</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = patients.map(patient => `
            <tr>
                <td><strong>${patient.fullName}</strong></td>
                <td>${patient.email}</td>
                <td>${patient.phone}</td>
                <td>${Utils.formatDate(patient.dob)}</td>
                <td>${patient.bloodType || '-'}</td>
                <td>${patient.insurance || '-'}</td>
                <td>
                    <div class="table-actions">
                        <button class="btn-icon btn-view" onclick="AdminDashboard.viewPatient('${patient.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-icon btn-edit" onclick="AdminDashboard.editPatient('${patient.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon btn-delete" onclick="AdminDashboard.deletePatient('${patient.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    },

    /**
     * Search patients
     */
    searchPatients: (term) => {
        AdminDashboard.loadPatients(term);
    },

    /**
     * Show patient modal
     */
    showPatientModal: (patientId = null) => {
        // Simplified version for now
        if (confirm('Fitur lengkap akan tersedia di versi premium. Lanjutkan dengan data dummy?')) {
            const newPatient = {
                fullName: 'Pasien Baru',
                email: 'pasien@email.com',
                phone: '08123456789',
                dob: '1990-01-01',
                gender: 'male',
                bloodType: 'O+'
            };
            
            StorageEngine.create('patients', newPatient);
            AdminDashboard.loadPatients();
            Utils.showNotification('Pasien dummy berhasil ditambahkan', 'success');
        }
    },

    /**
     * View patient details
     */
    viewPatient: (patientId) => {
        const patient = StorageEngine.findById('patients', patientId);
        if (!patient) return;
        
        alert(`Detail Pasien:\n\nNama: ${patient.fullName}\nEmail: ${patient.email}\nTelepon: ${patient.phone}\nTanggal Lahir: ${Utils.formatDate(patient.dob)}\nGolongan Darah: ${patient.bloodType || '-'}`);
    },

    /**
     * Edit patient
     */
    editPatient: (patientId) => {
        AdminDashboard.showPatientModal(patientId);
    },

    /**
     * Delete patient
     */
    deletePatient: (patientId) => {
        if (confirm('Apakah Anda yakin ingin menghapus pasien ini?')) {
            StorageEngine.delete('patients', patientId);
            AdminDashboard.loadPatients();
            Utils.showNotification('Pasien berhasil dihapus', 'success');
        }
    },

    /**
     * Load appointments for admin
     */
    loadAppointments: () => {
        const tbody = document.getElementById('appointmentsTable');
        const calendarView = document.getElementById('calendarView');
        
        if (!tbody || !calendarView) return;
        
        // Get all appointments
        const appointments = StorageEngine.findAll('appointments')
            .sort((a, b) => new Date(a.date) - new Date(b.date));
        
        // Load calendar view
        AdminDashboard.loadCalendarView(appointments);
        
        // Load appointment list
        if (appointments.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="empty-state">
                        <i class="fas fa-calendar-times"></i>
                        <p>Belum ada janji temu</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        tbody.innerHTML = appointments.map(app => {
            const patient = StorageEngine.findById('patients', app.patientId);
            const doctor = StorageEngine.findById('users', app.doctorId);
            
            return `
                <tr>
                    <td>${Utils.formatDate(app.date)}</td>
                    <td>${app.time}</td>
                    <td>${patient?.fullName || 'N/A'}</td>
                    <td>${app.type}</td>
                    <td>${app.duration} menit</td>
                    <td>${app.reason.substring(0, 30)}${app.reason.length > 30 ? '...' : ''}</td>
                    <td><span class="status-badge ${app.status === 'completed' ? 'success' : app.status === 'scheduled' ? 'info' : 'warning'}">${app.status}</span></td>
                    <td>
                        <div class="table-actions">
                            <button class="btn-icon btn-view" onclick="AdminDashboard.viewAppointment('${app.id}')">
                                <i class="fas fa-eye"></i>
                            </button>
                            <button class="btn-icon btn-edit" onclick="AdminDashboard.editAppointment('${app.id}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn-icon btn-delete" onclick="AdminDashboard.deleteAppointment('${app.id}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    },

    /**
     * Load calendar view for appointments
     */
    loadCalendarView: (appointments) => {
        const calendarView = document.getElementById('calendarView');
        if (!calendarView) return;
        
        // Create calendar for current month
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        
        // Get first day of month and total days
        const firstDay = new Date(currentYear, currentMonth, 1);
        const lastDay = new Date(currentYear, currentMonth + 1, 0);
        const totalDays = lastDay.getDate();
        const startingDay = firstDay.getDay(); // 0 = Sunday, 1 = Monday, etc.
        
        // Month names
        const monthNames = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];
        
        // Day names
        const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        
        // Create calendar HTML
        let calendarHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <h3>${monthNames[currentMonth]} ${currentYear}</h3>
                <div style="display: flex; gap: 0.5rem;">
                    <button class="btn-outline btn-sm" onclick="AdminDashboard.prevMonth()">
                        <i class="fas fa-chevron-left"></i>
                    </button>
                    <button class="btn-outline btn-sm" onclick="AdminDashboard.todayMonth()">
                        Hari Ini
                    </button>
                    <button class="btn-outline btn-sm" onclick="AdminDashboard.nextMonth()">
                        <i class="fas fa-chevron-right"></i>
                    </button>
                </div>
            </div>
            
            <div class="calendar">
        `;
        
        // Add day headers
        dayNames.forEach(day => {
            calendarHTML += `<div class="calendar-header">${day}</div>`;
        });
        
        // Add empty cells for days before the first day of month
        for (let i = 0; i < startingDay; i++) {
            calendarHTML += `<div class="calendar-day empty"></div>`;
        }
        
        // Add days of the month
        for (let day = 1; day <= totalDays; day++) {
            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayAppointments = appointments.filter(app => 
                app.date.startsWith(dateStr)
            );
            
            const isToday = day === now.getDate() && currentMonth === now.getMonth() && currentYear === now.getFullYear();
            
            calendarHTML += `
                <div class="calendar-day ${isToday ? 'today' : ''} ${dayAppointments.length > 0 ? 'has-appointment' : ''}">
                    <div class="calendar-day-number">${day}</div>
            `;
            
            // Add appointment indicators
            dayAppointments.slice(0, 3).forEach(app => {
                const patient = StorageEngine.findById('patients', app.patientId);
                calendarHTML += `
                    <div class="calendar-appointment" title="${patient?.fullName || 'N/A'} - ${app.time}">
                        ${app.time} - ${patient?.fullName?.split(' ')[0] || 'N/A'}
                    </div>
                `;
            });
            
            if (dayAppointments.length > 3) {
                calendarHTML += `<div class="calendar-appointment">+${dayAppointments.length - 3} lebih</div>`;
            }
            
            calendarHTML += `</div>`;
        }
        
        // Close calendar div
        calendarHTML += `</div>`;
        
        calendarView.innerHTML = calendarHTML;
        
        // Add calendar styles if not already added
        if (!document.getElementById('calendar-styles')) {
            const style = document.createElement('style');
            style.id = 'calendar-styles';
            style.textContent = `
                .calendar {
                    display: grid;
                    grid-template-columns: repeat(7, 1fr);
                    gap: 1px;
                    background-color: var(--gray-light);
                    border: 1px solid var(--gray-light);
                    border-radius: var(--border-radius);
                    overflow: hidden;
                }
                
                .calendar-header {
                    background-color: var(--light);
                    padding: 0.75rem;
                    text-align: center;
                    font-weight: 600;
                    color: var(--dark);
                }
                
                .calendar-day {
                    background-color: white;
                    padding: 0.5rem;
                    min-height: 100px;
                    cursor: pointer;
                    transition: var(--transition);
                }
                
                .calendar-day:hover {
                    background-color: #f8fafc;
                }
                
                .calendar-day.empty {
                    background-color: var(--light);
                    cursor: default;
                }
                
                .calendar-day.today {
                    background-color: #e0f2fe;
                    border: 2px solid var(--primary);
                }
                
                .calendar-day.has-appointment {
                    background-color: #f0f9ff;
                }
                
                .calendar-day-number {
                    font-weight: 600;
                    margin-bottom: 0.25rem;
                }
                
                .calendar-appointment {
                    font-size: 0.7rem;
                    background-color: var(--primary);
                    color: white;
                    padding: 2px 4px;
                    border-radius: 3px;
                    margin-bottom: 2px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }
                
                .btn-sm {
                    padding: 4px 8px;
                    font-size: 0.75rem;
                }
            `;
            document.head.appendChild(style);
        }
    },

    /**
     * Navigation for calendar
     */
    prevMonth: () => {
        alert('Fitur navigasi kalender akan tersedia di update berikutnya.');
    },

    nextMonth: () => {
        alert('Fitur navigasi kalender akan tersedia di update berikutnya.');
    },

    todayMonth: () => {
        alert('Fitur navigasi kalender akan tersedia di update berikutnya.');
    },

    /**
     * View appointment details
     */
    viewAppointment: (appointmentId) => {
        const appointment = StorageEngine.findById('appointments', appointmentId);
        if (!appointment) return;
        
        const patient = StorageEngine.findById('patients', appointment.patientId);
        const doctor = StorageEngine.findById('users', appointment.doctorId);
        
        const modal = document.getElementById('modalOverlay');
        const modalBody = modal.querySelector('.modal-body');
        
        modalBody.innerHTML = `
            <div style="max-width: 500px;">
                <h3 style="margin-bottom: 1rem;">Detail Janji Temu</h3>
                
                <div style="background: #f8fafc; padding: 1.5rem; border-radius: var(--border-radius); margin-bottom: 1.5rem;">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                        <div>
                            <strong>Tanggal:</strong><br>
                            ${Utils.formatDate(appointment.date)}
                        </div>
                        <div>
                            <strong>Waktu:</strong><br>
                            ${appointment.time}
                        </div>
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong>Pasien:</strong><br>
                        ${patient?.fullName || 'N/A'}
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong>Jenis Konsultasi:</strong><br>
                        ${appointment.type}
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong>Durasi:</strong><br>
                        ${appointment.duration} menit
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <strong>Status:</strong><br>
                        <span class="status-badge ${appointment.status === 'completed' ? 'success' : appointment.status === 'scheduled' ? 'info' : 'warning'}">
                            ${appointment.status}
                        </span>
                    </div>
                </div>
                
                <div style="margin-bottom: 1.5rem;">
                    <h4 style="margin-bottom: 0.5rem;">Alasan Konsultasi</h4>
                    <p>${appointment.reason}</p>
                </div>
                
                ${appointment.notes ? `
                    <div style="margin-bottom: 1.5rem;">
                        <h4 style="margin-bottom: 0.5rem;">Catatan</h4>
                        <p>${appointment.notes}</p>
                    </div>
                ` : ''}
                
                <div class="form-actions">
                    <button type="button" class="btn-secondary modal-close">Tutup</button>
                    ${appointment.status === 'scheduled' ? `
                        <button class="btn-primary" onclick="AdminDashboard.startAppointmentSession('${appointment.id}')">
                            <i class="fas fa-play"></i> Mulai Sesi
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
        
        modal.classList.remove('hidden');
        
        // Close modal handler
        modal.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        });
    },

    /**
     * Start appointment session
     */
    startAppointmentSession: (appointmentId) => {
        const appointment = StorageEngine.findById('appointments', appointmentId);
        if (!appointment) return;
        
        // Update appointment status
        appointment.status = 'active';
        StorageEngine.update('appointments', appointmentId, { status: 'active' });
        
        // Create telehealth session
        const session = {
            id: Utils.generateId('session_'),
            appointmentId: appointmentId,
            patientId: appointment.patientId,
            doctorId: appointment.doctorId,
            startTime: new Date().toISOString(),
            status: 'active',
            type: appointment.type === 'Telehealth' ? 'video' : 'in_person'
        };
        
        StorageEngine.create('telehealthSessions', session);
        
        // Close modal
        document.getElementById('modalOverlay').classList.add('hidden');
        
        // Show success message
        Utils.showNotification('Sesi janji temu dimulai', 'success');
        
        // Redirect to telehealth module
        AdminDashboard.showModule('telehealth');
    },

    /**
     * Show appointment modal
     */
    showAppointmentModal: (appointmentId = null) => {
        const modal = document.getElementById('modalOverlay');
        const modalBody = modal.querySelector('.modal-body');
        
        const isEdit = appointmentId !== null;
        const appointment = isEdit ? StorageEngine.findById('appointments', appointmentId) : null;
        const patients = StorageEngine.findAll('patients');
        
        modalBody.innerHTML = `
            <form id="appointmentForm">
                <div class="form-group">
                    <label for="modalPatient" class="form-label">Pasien</label>
                    <select id="modalPatient" class="form-select" required>
                        <option value="">Pilih Pasien</option>
                        ${patients.map(p => `
                            <option value="${p.id}" ${isEdit && appointment.patientId === p.id ? 'selected' : ''}>
                                ${p.fullName}
                            </option>
                        `).join('')}
                    </select>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="modalDate" class="form-label">Tanggal</label>
                        <input type="date" id="modalDate" class="form-control" 
                               value="${isEdit ? appointment.date.split('T')[0] : new Date().toISOString().split('T')[0]}" 
                               required>
                    </div>
                    <div class="form-group">
                        <label for="modalTime" class="form-label">Waktu</label>
                        <input type="time" id="modalTime" class="form-control" 
                               value="${isEdit ? appointment.time : '10:00'}" required>
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="modalDuration" class="form-label">Durasi (menit)</label>
                        <select id="modalDuration" class="form-select" required>
                            <option value="15" ${isEdit && appointment.duration === 15 ? 'selected' : ''}>15 menit</option>
                            <option value="30" ${(!isEdit || appointment.duration === 30) ? 'selected' : ''}>30 menit</option>
                            <option value="45" ${isEdit && appointment.duration === 45 ? 'selected' : ''}>45 menit</option>
                            <option value="60" ${isEdit && appointment.duration === 60 ? 'selected' : ''}>60 menit</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="modalType" class="form-label">Jenis Konsultasi</label>
                        <select id="modalType" class="form-select" required>
                            <option value="Kunjungan" ${isEdit && appointment.type === 'Kunjungan' ? 'selected' : ''}>Kunjungan</option>
                            <option value="Telehealth" ${(!isEdit || appointment.type === 'Telehealth') ? 'selected' : ''}>Telehealth</option>
                            <option value="Kontrol" ${isEdit && appointment.type === 'Kontrol' ? 'selected' : ''}>Kontrol</option>
                            <option value="Emergency" ${isEdit && appointment.type === 'Emergency' ? 'selected' : ''}>Emergency</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="modalReason" class="form-label">Alasan Konsultasi</label>
                    <textarea id="modalReason" class="form-control" rows="3" required>${isEdit ? appointment.reason : ''}</textarea>
                </div>
                
                <div class="form-group">
                    <label for="modalNotes" class="form-label">Catatan</label>
                    <textarea id="modalNotes" class="form-control" rows="2">${isEdit ? appointment.notes : ''}</textarea>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn-secondary modal-close">Batal</button>
                    <button type="submit" class="btn-primary">
                        ${isEdit ? 'Perbarui Janji' : 'Buat Janji'}
                    </button>
                </div>
            </form>
        `;
        
        // Show modal
        modal.classList.remove('hidden');
        
        // Form submission
        document.getElementById('appointmentForm').addEventListener('submit', (e) => {
            e.preventDefault();
            
            const appointmentData = {
                patientId: document.getElementById('modalPatient').value,
                date: new Date(document.getElementById('modalDate').value).toISOString(),
                time: document.getElementById('modalTime').value,
                duration: parseInt(document.getElementById('modalDuration').value),
                type: document.getElementById('modalType').value,
                reason: document.getElementById('modalReason').value,
                notes: document.getElementById('modalNotes').value,
                status: 'scheduled',
                doctorId: Utils.getCurrentUser().id
            };
            
            if (isEdit) {
                StorageEngine.update('appointments', appointmentId, appointmentData);
                Utils.showNotification('Janji berhasil diperbarui', 'success');
            } else {
                StorageEngine.create('appointments', appointmentData);
                Utils.showNotification('Janji berhasil dibuat', 'success');
            }
            
            // Close modal and refresh
            modal.classList.add('hidden');
            AdminDashboard.loadUpcomingAppointments();
            AdminDashboard.loadAppointments();
        });
        
        // Close modal handlers
        modal.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        });
    },

    /**
     * Edit appointment
     */
    editAppointment: (appointmentId) => {
        AdminDashboard.showAppointmentModal(appointmentId);
    },

    /**
     * Delete appointment
     */
    deleteAppointment: (appointmentId) => {
        if (confirm('Apakah Anda yakin ingin menghapus janji ini?')) {
            StorageEngine.delete('appointments', appointmentId);
            AdminDashboard.loadUpcomingAppointments();
            AdminDashboard.loadAppointments();
            Utils.showNotification('Janji berhasil dihapus', 'success');
        }
    },

    /**
     * Load telehealth sessions
     */
    loadTelehealthSessions: () => {
        const sessions = StorageEngine.findAll('telehealthSessions')
            .sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
        
        const container = document.getElementById('activeSessionsContainer');
        const historyTbody = document.getElementById('sessionHistory');
        
        if (!container || !historyTbody) return;
        
        // Active sessions
        const activeSessions = sessions.filter(s => s.status === 'active');
        if (activeSessions.length > 0) {
            container.innerHTML = activeSessions.map(session => {
                const patient = StorageEngine.findById('patients', session.patientId);
                return `
                    <div class="dashboard-card">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Sesi Aktif</h3>
                            <div class="dashboard-card-icon danger">
                                <i class="fas fa-video"></i>
                            </div>
                        </div>
                        <p><strong>Pasien:</strong> ${patient?.fullName || 'N/A'}</p>
                        <p><strong>Mulai:</strong> ${Utils.formatDate(session.startTime, true)}</p>
                        <p><strong>Durasi:</strong> ${session.duration || '0'} menit</p>
                        <button class="btn-primary mt-1" onclick="AdminDashboard.joinSession('${session.id}')">
                            <i class="fas fa-video"></i> Gabung Sesi
                        </button>
                    </div>
                `;
            }).join('');
        } else {
            container.innerHTML = `
                <div class="dashboard-card">
                    <div class="dashboard-card-header">
                        <h3 class="dashboard-card-title">Tidak Ada Sesi Aktif</h3>
                        <div class="dashboard-card-icon">
                            <i class="fas fa-video-slash"></i>
                        </div>
                    </div>
                    <p>Mulai sesi telehealth baru untuk berkomunikasi dengan pasien.</p>
                    <button class="btn-primary mt-1" onclick="AdminDashboard.startNewSession()">
                        <i class="fas fa-plus"></i> Mulai Sesi Baru
                    </button>
                </div>
            `;
        }
        
        // Session history
        const pastSessions = sessions.filter(s => s.status === 'completed').slice(0, 10);
        if (pastSessions.length > 0) {
            historyTbody.innerHTML = pastSessions.map(session => {
                const patient = StorageEngine.findById('patients', session.patientId);
                return `
                    <tr>
                        <td>${Utils.formatDate(session.startTime, true)}</td>
                        <td>${patient?.fullName || 'N/A'}</td>
                        <td>${session.duration || '0'} menit</td>
                        <td>${session.diagnosis || '-'}</td>
                        <td><span class="status-badge success">${session.status}</span></td>
                        <td>${session.notes || '-'}</td>
                    </tr>
                `;
            }).join('');
        } else {
            historyTbody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <i class="fas fa-history"></i>
                        <p>Belum ada riwayat sesi</p>
                    </td>
                </tr>
            `;
        }
    },

    /**
     * Start telehealth session
     */
    startTelehealthSession: () => {
        // Simulate starting a session
        const session = {
            id: Utils.generateId('session_'),
            patientId: 'patient_001', // Mock patient
            doctorId: Utils.getCurrentUser().id,
            startTime: new Date().toISOString(),
            status: 'active',
            type: 'video'
        };
        
        StorageEngine.create('telehealthSessions', session);
        AdminDashboard.loadTelehealthSessions();
        
        // Update video UI
        const videoArea = document.querySelector('#telehealth-module [style*="background: #333"]');
        if (videoArea) {
            videoArea.innerHTML = `
                <div style="color: white; text-align: center; padding: 1rem;">
                    <h4 style="margin-bottom: 1rem;">Sesi Telehealth Aktif</h4>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                        <div style="background: #444; border-radius: var(--border-radius); padding: 2rem;">
                            <i class="fas fa-user-md" style="font-size: 2rem; margin-bottom: 1rem;"></i>
                            <p>Dokter (Anda)</p>
                        </div>
                        <div style="background: #444; border-radius: var(--border-radius); padding: 2rem;">
                            <i class="fas fa-user-injured" style="font-size: 2rem; margin-bottom: 1rem;"></i>
                            <p>Pasien</p>
                        </div>
                    </div>
                    <div style="display: flex; gap: 1rem; justify-content: center;">
                        <button class="btn-primary" onclick="AdminDashboard.endSession('${session.id}')">
                            <i class="fas fa-stop"></i> Akhiri Sesi
                        </button>
                        <button class="btn-secondary">
                            <i class="fas fa-microphone"></i> Mute
                        </button>
                        <button class="btn-secondary">
                            <i class="fas fa-video-slash"></i> Matikan Video
                        </button>
                    </div>
                </div>
            `;
        }
        
        Utils.showNotification('Sesi telehealth dimulai', 'success');
    },

    /**
     * End telehealth session
     */
    endSession: (sessionId) => {
        if (confirm('Akhiri sesi telehealth?')) {
            StorageEngine.update('telehealthSessions', sessionId, {
                status: 'completed',
                endTime: new Date().toISOString(),
                duration: 15 // Mock duration
            });
            
            AdminDashboard.loadTelehealthSessions();
            Utils.showNotification('Sesi telehealth berakhir', 'success');
        }
    },

    /**
     * Join existing session
     */
    joinSession: (sessionId) => {
        const session = StorageEngine.findById('telehealthSessions', sessionId);
        if (session) {
            Utils.showNotification('Bergabung dengan sesi telehealth', 'info');
            // In a real app, this would connect to WebRTC video call
        }
    },

    /**
     * Start new telehealth session
     */
    startNewSession: () => {
        alert('Fitur mulai sesi baru akan tersedia di update berikutnya.');
    },

    /**
     * Load products for telemedicine
     */
    loadProducts: (category = 'all') => {
        const grid = document.getElementById('productsGrid');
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
                        <button class="btn-primary btn-sm" onclick="AdminDashboard.addToCart('${product.id}')">
                            <i class="fas fa-cart-plus"></i> Tambah
                        </button>
                    </div>
                    ${product.prescriptionRequired ? 
                        '<span class="prescription-badge"><i class="fas fa-prescription"></i> Butuh Resep</span>' : ''}
                </div>
            </div>
        `).join('');
        
        // Add product card styles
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
     * Load shopping cart
     */
    loadShoppingCart: () => {
        const tbody = document.getElementById('shoppingCart');
        const totalEl = document.getElementById('cartTotal');
        
        if (!tbody || !totalEl) return;
        
        // Get cart from localStorage
        let cart = JSON.parse(localStorage.getItem('shoppingCart') || '[]');
        
        if (cart.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state">
                        <i class="fas fa-shopping-cart"></i>
                        <p>Keranjang belanja kosong</p>
                    </td>
                </tr>
            `;
            totalEl.textContent = 'Rp 0';
            return;
        }
        
        // Calculate total
        let total = 0;
        
        // Render cart items
        tbody.innerHTML = cart.map(item => {
            const product = StorageEngine.findById('shop', item.productId);
            if (!product) return '';
            
            const subtotal = product.price * item.quantity;
            total += subtotal;
            
            return `
                <tr>
                    <td>${product.name}</td>
                    <td>${Utils.formatCurrency(product.price)}</td>
                    <td>
                        <input type="number" min="1" value="${item.quantity}" 
                               onchange="AdminDashboard.updateCartQuantity('${item.productId}', this.value)"
                               style="width: 60px; padding: 4px; text-align: center;">
                    </td>
                    <td>${Utils.formatCurrency(subtotal)}</td>
                    <td>
                        <button class="btn-icon btn-delete" onclick="AdminDashboard.removeFromCart('${item.productId}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
        
        totalEl.textContent = Utils.formatCurrency(total);
    },

    /**
     * Add product to cart
     */
    addToCart: (productId) => {
        let cart = JSON.parse(localStorage.getItem('shoppingCart') || '[]');
        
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
        
        localStorage.setItem('shoppingCart', JSON.stringify(cart));
        AdminDashboard.loadShoppingCart();
        Utils.showNotification('Produk ditambahkan ke keranjang', 'success');
    },

    /**
     * Remove product from cart
     */
    removeFromCart: (productId) => {
        let cart = JSON.parse(localStorage.getItem('shoppingCart') || '[]');
        cart = cart.filter(item => item.productId !== productId);
        localStorage.setItem('shoppingCart', JSON.stringify(cart));
        AdminDashboard.loadShoppingCart();
        Utils.showNotification('Produk dihapus dari keranjang', 'success');
    },

    /**
     * Update cart quantity
     */
    updateCartQuantity: (productId, quantity) => {
        const qty = parseInt(quantity);
        if (qty < 1) {
            AdminDashboard.removeFromCart(productId);
            return;
        }
        
        let cart = JSON.parse(localStorage.getItem('shoppingCart') || '[]');
        const item = cart.find(item => item.productId === productId);
        
        if (item) {
            item.quantity = qty;
            localStorage.setItem('shoppingCart', JSON.stringify(cart));
            AdminDashboard.loadShoppingCart();
        }
    },

    /**
     * Process checkout
     */
    processCheckout: () => {
        const cart = JSON.parse(localStorage.getItem('shoppingCart') || '[]');
        
        if (cart.length === 0) {
            Utils.showNotification('Keranjang belanja kosong', 'error');
            return;
        }
        
        // Create order
        const order = {
            id: Utils.generateId('order_'),
            patientId: Utils.getCurrentUser().id,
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
            createdAt: new Date().toISOString()
        };
        
        // Save order
        const orders = JSON.parse(localStorage.getItem('orders') || '[]');
        orders.push(order);
        localStorage.setItem('orders', JSON.stringify(orders));
        
        // Clear cart
        localStorage.setItem('shoppingCart', '[]');
        
        // Update UI
        AdminDashboard.loadShoppingCart();
        
        // Show success message
        Utils.showNotification(`Pesanan #${order.id} berhasil dibuat! Total: ${Utils.formatCurrency(order.total)}`, 'success');
        
        // Simulate payment process
        setTimeout(() => {
            if (confirm('Lanjutkan ke pembayaran?')) {
                // Simulate successful payment
                order.status = 'paid';
                order.paidAt = new Date().toISOString();
                localStorage.setItem('orders', JSON.stringify(orders));
                
                Utils.showNotification('Pembayaran berhasil! Pesanan akan diproses.', 'success');
            }
        }, 500);
    },

    /**
     * Load billing module
     */
    loadBilling: () => {
        const module = document.getElementById('billing-module');
        if (!module) return;
        
        module.innerHTML = `
            <div class="form-section">
                <h3 class="form-section-title">Manajemen Penagihan</h3>
                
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
                        <div class="dashboard-card-change">Bulan ini</div>
                    </div>
                    
                    <div class="dashboard-card">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Rata-rata Waktu Bayar</h3>
                            <div class="dashboard-card-icon primary">
                                <i class="fas fa-calendar"></i>
                            </div>
                        </div>
                        <div class="dashboard-card-value" id="avgPaymentTime">7 hari</div>
                        <div class="dashboard-card-change">-2 hari dari bulan lalu</div>
                    </div>
                </div>
                
                <div class="table-container">
                    <div class="table-header">
                        <h3 class="table-title">Daftar Tagihan</h3>
                        <button class="btn-primary" onclick="AdminDashboard.createNewBill()">
                            <i class="fas fa-plus"></i> Buat Tagihan
                        </button>
                    </div>
                    <div class="table-responsive">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>No. Tagihan</th>
                                    <th>Pasien</th>
                                    <th>Tanggal</th>
                                    <th>Jatuh Tempo</th>
                                    <th>Jumlah</th>
                                    <th>Status</th>
                                    <th>Aksi</th>
                                </tr>
                            </thead>
                            <tbody id="billingList">
                                <tr>
                                    <td colspan="7" class="empty-state">
                                        <i class="fas fa-file-invoice"></i>
                                        <p>Belum ada data tagihan</p>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
        
        // Load billing data
        AdminDashboard.loadBillingData();
    },

    /**
     * Load billing data
     */
    loadBillingData: () => {
        const bills = StorageEngine.findAll('billing');
        
        // Calculate stats
        const pendingBills = bills.filter(bill => bill.status === 'pending');
        const paidBills = bills.filter(bill => bill.status === 'paid');
        const totalPaid = paidBills.reduce((sum, bill) => sum + bill.total, 0);
        
        // Update UI
        const pendingBillsCount = document.getElementById('pendingBillsCount');
        const totalPaidEl = document.getElementById('totalPaid');
        
        if (pendingBillsCount) pendingBillsCount.textContent = pendingBills.length;
        if (totalPaidEl) totalPaidEl.textContent = Utils.formatCurrency(totalPaid);
        
        // Load billing list
        const billingList = document.getElementById('billingList');
        if (!billingList || bills.length === 0) return;
        
        billingList.innerHTML = bills.map(bill => {
            const patient = StorageEngine.findById('patients', bill.patientId);
            
            return `
                <tr>
                    <td>${bill.id}</td>
                    <td>${patient?.fullName || 'N/A'}</td>
                    <td>${Utils.formatDate(bill.createdAt)}</td>
                    <td>${bill.dueDate ? Utils.formatDate(bill.dueDate) : '-'}</td>
                    <td>${Utils.formatCurrency(bill.total)}</td>
                    <td><span class="status-badge ${bill.status === 'paid' ? 'success' : bill.status === 'pending' ? 'warning' : 'danger'}">${bill.status}</span></td>
                    <td>
                        <div class="table-actions">
                            <button class="btn-icon btn-view" onclick="AdminDashboard.viewBill('${bill.id}')">
                                <i class="fas fa-eye"></i>
                            </button>
                            ${bill.status === 'pending' ? `
                                <button class="btn-icon btn-edit" onclick="AdminDashboard.markBillAsPaid('${bill.id}')">
                                    <i class="fas fa-check"></i>
                                </button>
                            ` : ''}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    },

    /**
     * Create new bill
     */
    createNewBill: () => {
        alert('Fitur buat tagihan baru akan tersedia di update berikutnya.');
    },

    /**
     * View bill details
     */
    viewBill: (billId) => {
        alert('Fitur lihat detail tagihan akan tersedia di update berikutnya.');
    },

    /**
     * Mark bill as paid
     */
    markBillAsPaid: (billId) => {
        if (confirm('Tandai tagihan sebagai sudah dibayar?')) {
            StorageEngine.update('billing', billId, { 
                status: 'paid',
                paidAt: new Date().toISOString()
            });
            AdminDashboard.loadBillingData();
            Utils.showNotification('Tagihan berhasil ditandai sebagai dibayar', 'success');
        }
    },

    /**
     * Load templates module
     */
    loadTemplates: () => {
        const module = document.getElementById('templates-module');
        if (!module) return;
        
        module.innerHTML = `
            <div class="form-section">
                <h3 class="form-section-title">Template Dokumen Medis</h3>
                <p style="margin-bottom: 1.5rem;">Template standar untuk dokumentasi medis dan administrasi.</p>
                
                <div class="dashboard-grid" style="margin-bottom: 2rem;">
                    <div class="dashboard-card" onclick="AdminDashboard.openTemplate('superbill')" style="cursor: pointer;">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Superbill</h3>
                            <div class="dashboard-card-icon primary">
                                <i class="fas fa-file-invoice-dollar"></i>
                            </div>
                        </div>
                        <p>Template billing medis lengkap</p>
                    </div>
                    
                    <div class="dashboard-card" onclick="AdminDashboard.openTemplate('soap')" style="cursor: pointer;">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">SOAP Notes</h3>
                            <div class="dashboard-card-icon success">
                                <i class="fas fa-file-medical"></i>
                            </div>
                        </div>
                        <p>Subjective, Objective, Assessment, Plan</p>
                    </div>
                    
                    <div class="dashboard-card" onclick="AdminDashboard.openTemplate('hippa')" style="cursor: pointer;">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">HIPAA Form</h3>
                            <div class="dashboard-card-icon warning">
                                <i class="fas fa-shield-alt"></i>
                            </div>
                        </div>
                        <p>Form kepatuhan privasi pasien</p>
                    </div>
                    
                    <div class="dashboard-card" onclick="AdminDashboard.openTemplate('careplan')" style="cursor: pointer;">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Care Plan</h3>
                            <div class="dashboard-card-icon danger">
                                <i class="fas fa-heart"></i>
                            </div>
                        </div>
                        <p>Rencana perawatan pasien</p>
                    </div>
                </div>
                
                <div style="background: white; border-radius: var(--border-radius); padding: 2rem; box-shadow: var(--box-shadow);">
                    <h4 style="margin-bottom: 1rem;">Template Lainnya</h4>
                    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem;">
                        <button class="btn-outline" onclick="AdminDashboard.openTemplate('mental')">Mental Status Exam</button>
                        <button class="btn-outline" onclick="AdminDashboard.openTemplate('physical')">Physical Exam</button>
                        <button class="btn-outline" onclick="AdminDashboard.openTemplate('biosocial')">Bio-social Assessment</button>
                        <button class="btn-outline" onclick="AdminDashboard.openTemplate('ati')">ATI Diagnostic</button>
                        <button class="btn-outline" onclick="AdminDashboard.openTemplate('nursing')">Catatan Keperawatan</button>
                        <button class="btn-outline" onclick="AdminDashboard.openTemplate('progress')">Progress Notes</button>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Open template
     */
    openTemplate: (templateType) => {
        const modal = document.getElementById('modalOverlay');
        const modalBody = modal.querySelector('.modal-body');
        
        let templateData = {
            title: '',
            content: ''
        };
        
        switch (templateType) {
            case 'superbill':
                templateData.title = 'Superbill - Template Billing Medis';
                templateData.content = `
                    <div style="max-width: 800px;">
                        <div style="text-align: center; margin-bottom: 2rem;">
                            <h2>SUPERBILL MEDIS</h2>
                            <p>Rumah Sakit/Klinik: ___________________________</p>
                            <p>Tanggal: ___________________________</p>
                        </div>
                        
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; margin-bottom: 2rem;">
                            <div>
                                <h4>INFORMASI PASIEN</h4>
                                <p>Nama: ___________________________</p>
                                <p>Tanggal Lahir: ___________________________</p>
                                <p>Alamat: ___________________________</p>
                                <p>Telepon: ___________________________</p>
                                <p>Asuransi: ___________________________</p>
                                <p>No. Asuransi: ___________________________</p>
                            </div>
                            
                            <div>
                                <h4>INFORMASI PENYEDIA LAYANAN</h4>
                                <p>Nama Dokter: ___________________________</p>
                                <p>NPI: ___________________________</p>
                                <p>Alamat: ___________________________</p>
                                <p>Telepon: ___________________________</p>
                                <p>Tax ID: ___________________________</p>
                            </div>
                        </div>
                        
                        <div style="margin-bottom: 2rem;">
                            <h4>DIAGNOSIS</h4>
                            <table style="width: 100%; border-collapse: collapse;">
                                <thead>
                                    <tr style="border-bottom: 2px solid #ddd;">
                                        <th style="padding: 8px; text-align: left;">Kode ICD-10</th>
                                        <th style="padding: 8px; text-align: left;">Deskripsi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr style="border-bottom: 1px solid #ddd;">
                                        <td style="padding: 8px;">___________________</td>
                                        <td style="padding: 8px;">___________________</td>
                                    </tr>
                                    <tr style="border-bottom: 1px solid #ddd;">
                                        <td style="padding: 8px;">___________________</td>
                                        <td style="padding: 8px;">___________________</td>
                                    </tr>
                                    <tr style="border-bottom: 1px solid #ddd;">
                                        <td style="padding: 8px;">___________________</td>
                                        <td style="padding: 8px;">___________________</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        
                        <div style="margin-bottom: 2rem;">
                            <h4>PROSEDUR & LAYANAN</h4>
                            <table style="width: 100%; border-collapse: collapse;">
                                <thead>
                                    <tr style="border-bottom: 2px solid #ddd;">
                                        <th style="padding: 8px; text-align: left;">Tanggal</th>
                                        <th style="padding: 8px; text-align: left;">Kode CPT</th>
                                        <th style="padding: 8px; text-align: left;">Deskripsi</th>
                                        <th style="padding: 8px; text-align: left;">Jumlah</th>
                                        <th style="padding: 8px; text-align: left;">Biaya</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${Array.from({length: 5}).map(() => `
                                        <tr style="border-bottom: 1px solid #ddd;">
                                            <td style="padding: 8px;">___________________</td>
                                            <td style="padding: 8px;">___________________</td>
                                            <td style="padding: 8px;">___________________</td>
                                            <td style="padding: 8px;">___________________</td>
                                            <td style="padding: 8px;">___________________</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                        
                        <div style="display: flex; justify-content: space-between; margin-top: 2rem;">
                            <div>
                                <p><strong>TOTAL BIAYA:</strong> ___________________</p>
                                <p><strong>TOTAL YANG DITANGGUNG ASURANSI:</strong> ___________________</p>
                                <p><strong>TOTAL YANG HARUS DIBayar PASIEN:</strong> ___________________</p>
                            </div>
                            <div style="text-align: center;">
                                <p>Tanda Tangan Dokter</p>
                                <p>___________________________</p>
                                <p>Nama & Cap Dokter</p>
                            </div>
                        </div>
                    </div>
                `;
                break;
                
            case 'soap':
                templateData.title = 'SOAP Notes Template';
                templateData.content = `
                    <div style="max-width: 800px;">
                        <h2>CATATAN SOAP (Subjective, Objective, Assessment, Plan)</h2>
                        
                        <div style="margin-bottom: 2rem;">
                            <h3>INFORMASI PASIEN</h3>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                                <p><strong>Nama:</strong> ___________________________</p>
                                <p><strong>Tanggal Lahir:</strong> ___________________________</p>
                                <p><strong>Tanggal Konsultasi:</strong> ___________________________</p>
                                <p><strong>Waktu:</strong> ___________________________</p>
                                <p><strong>Dokter:</strong> ___________________________</p>
                                <p><strong>ID Rekam Medis:</strong> ___________________________</p>
                            </div>
                        </div>
                        
                        <div style="margin-bottom: 2rem;">
                            <h3>S - SUBJECTIVE</h3>
                            <p><strong>Keluhan Utama:</strong></p>
                            <p>___________________________________________________________</p>
                            <p>___________________________________________________________</p>
                            
                            <p><strong>Riwayat Penyakit Sekarang:</strong></p>
                            <p>___________________________________________________________</p>
                            <p>___________________________________________________________</p>
                            
                            <p><strong>Riwayat Medis:</strong></p>
                            <p>___________________________________________________________</p>
                            <p>___________________________________________________________</p>
                            
                            <p><strong>Riwayat Pengobatan:</strong></p>
                            <p>___________________________________________________________</p>
                            <p>___________________________________________________________</p>
                            
                            <p><strong>Alergi:</strong> ___________________________</p>
                            <p><strong>Riwayat Sosial:</strong> ___________________________</p>
                        </div>
                        
                        <div style="margin-bottom: 2rem;">
                            <h3>O - OBJECTIVE</h3>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                                <p><strong>Tanda Vital:</strong></p>
                                <p><strong>Hasil Pemeriksaan:</strong></p>
                                <p>TD: ______/______ mmHg</p>
                                <p>________________________________________________</p>
                                <p>HR: ______ bpm</p>
                                <p>________________________________________________</p>
                                <p>RR: ______ /menit</p>
                                <p>________________________________________________</p>
                                <p>Suhu: ______ °C</p>
                                <p>________________________________________________</p>
                                <p>SpO2: ______ %</p>
                                <p>________________________________________________</p>
                                <p>BB: ______ kg / TB: ______ cm</p>
                                <p>________________________________________________</p>
                            </div>
                            
                            <p><strong>Pemeriksaan Fisik:</strong></p>
                            <p>___________________________________________________________</p>
                            <p>___________________________________________________________</p>
                            
                            <p><strong>Hasil Laboratorium/Diagnostik:</strong></p>
                            <p>___________________________________________________________</p>
                            <p>___________________________________________________________</p>
                        </div>
                        
                        <div style="margin-bottom: 2rem;">
                            <h3>A - ASSESSMENT</h3>
                            <p><strong>Diagnosis:</strong></p>
                            <p>1. _______________________________________________________</p>
                            <p>2. _______________________________________________________</p>
                            <p>3. _______________________________________________________</p>
                            
                            <p><strong>Analisis:</strong></p>
                            <p>___________________________________________________________</p>
                            <p>___________________________________________________________</p>
                        </div>
                        
                        <div style="margin-bottom: 2rem;">
                            <h3>P - PLAN</h3>
                            <p><strong>Pengobatan:</strong></p>
                            <p>1. _______________________________________________________</p>
                            <p>2. _______________________________________________________</p>
                            <p>3. _______________________________________________________</p>
                            
                            <p><strong>Edukasi:</strong></p>
                            <p>___________________________________________________________</p>
                            <p>___________________________________________________________</p>
                            
                            <p><strong>Follow-up:</strong></p>
                            <p>___________________________________________________________</p>
                            <p>___________________________________________________________</p>
                            
                            <p><strong>Rujukan:</strong> ___________________________</p>
                        </div>
                        
                        <div style="margin-top: 2rem; border-top: 1px solid #ddd; padding-top: 1rem;">
                            <div style="display: flex; justify-content: space-between;">
                                <div>
                                    <p>Tanda Tangan Pasien/Keluarga</p>
                                    <p>___________________________</p>
                                </div>
                                <div>
                                    <p>Tanda Tangan Dokter</p>
                                    <p>___________________________</p>
                                    <p>Nama Dokter: ___________________________</p>
                                    <p>Lisensi: ___________________________</p>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
                break;
                
            default:
                templateData.title = 'Template Medis';
                templateData.content = '<p>Template sedang dalam pengembangan.</p>';
        }
        
        modalBody.innerHTML = `
            <div style="max-height: 80vh; overflow-y: auto;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                    <h3>${templateData.title}</h3>
                    <div style="display: flex; gap: 0.5rem;">
                        <button class="btn-outline" onclick="AdminDashboard.printTemplate()">
                            <i class="fas fa-print"></i> Cetak
                        </button>
                        <button class="btn-outline" onclick="AdminDashboard.downloadTemplate()">
                            <i class="fas fa-download"></i> Unduh PDF
                        </button>
                    </div>
                </div>
                
                ${templateData.content}
                
                <div class="form-actions" style="margin-top: 2rem;">
                    <button type="button" class="btn-secondary modal-close">Tutup</button>
                    <button class="btn-primary" onclick="AdminDashboard.saveTemplate()">
                        <i class="fas fa-save"></i> Simpan Template
                    </button>
                </div>
            </div>
        `;
        
        modal.classList.remove('hidden');
        
        // Close modal handlers
        modal.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        });
    },

    /**
     * Print template
     */
    printTemplate: () => {
        window.print();
    },

    /**
     * Download template
     */
    downloadTemplate: () => {
        alert('Fitur unduh PDF akan tersedia di update berikutnya.');
    },

    /**
     * Save template
     */
    saveTemplate: () => {
        Utils.showNotification('Template berhasil disimpan', 'success');
    },

    /**
     * Initialize AI Assistant
     */
    initAIAssistant: () => {
        const module = document.getElementById('ai-assistant-module');
        if (!module) return;
        
        module.innerHTML = `
            <div class="form-section">
                <h3 class="form-section-title">Asisten AI MediAI</h3>
                <p>Asisten AI cerdas untuk membantu diagnosis, rekomendasi pengobatan, dan analisis data medis.</p>
                
                <div class="dashboard-grid" style="margin: 2rem 0;">
                    <div class="dashboard-card">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Diagnosis AI</h3>
                            <div class="dashboard-card-icon primary">
                                <i class="fas fa-stethoscope"></i>
                            </div>
                        </div>
                        <p>Analisis gejala untuk rekomendasi diagnosis awal</p>
                        <button class="btn-primary mt-1" onclick="AdminDashboard.openAIDiagnosis()">
                            <i class="fas fa-robot"></i> Mulai Analisis
                        </button>
                    </div>
                    
                    <div class="dashboard-card">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Interaksi Obat</h3>
                            <div class="dashboard-card-icon warning">
                                <i class="fas fa-pills"></i>
                            </div>
                        </div>
                        <p>Cek interaksi obat dan efek samping</p>
                        <button class="btn-primary mt-1" onclick="AdminDashboard.openDrugInteraction()">
                            <i class="fas fa-search"></i> Cek Interaksi
                        </button>
                    </div>
                    
                    <div class="dashboard-card">
                        <div class="dashboard-card-header">
                            <h3 class="dashboard-card-title">Analisis Data</h3>
                            <div class="dashboard-card-icon success">
                                <i class="fas fa-chart-bar"></i>
                            </div>
                        </div>
                        <p>Analisis pola penyakit dan tren kesehatan</p>
                        <button class="btn-primary mt-1" onclick="AdminDashboard.openDataAnalysis()">
                            <i class="fas fa-chart-line"></i> Analisis Data
                        </button>
                    </div>
                </div>
                
                <!-- AI Chat Interface -->
                <div style="background: white; border-radius: var(--border-radius); padding: 2rem; margin-top: 2rem; box-shadow: var(--box-shadow);">
                    <h3 style="margin-bottom: 1rem;">Tanya Asisten AI</h3>
                    <div id="aiChat" style="height: 300px; overflow-y: auto; margin-bottom: 1rem; border: 1px solid var(--gray-light); border-radius: var(--border-radius); padding: 1rem;">
                        <div class="ai-message ai-response">
                            <strong>Asisten AI:</strong> Halo! Saya Asisten AI MediAI. Saya bisa membantu dengan diagnosis, rekomendasi pengobatan, analisis data medis, dan informasi kesehatan. Apa yang bisa saya bantu?
                        </div>
                    </div>
                    <div style="display: flex; gap: 0.5rem;">
                        <input type="text" id="aiInput" class="form-control" placeholder="Tanyakan sesuatu tentang kesehatan...">
                        <button class="btn-primary" onclick="AdminDashboard.sendAIMessage()">
                            <i class="fas fa-paper-plane"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        // Add AI chat styles
        if (!document.getElementById('ai-chat-styles')) {
            const style = document.createElement('style');
            style.id = 'ai-chat-styles';
            style.textContent = `
                .ai-message {
                    padding: 10px 15px;
                    margin-bottom: 10px;
                    border-radius: 10px;
                    max-width: 80%;
                }
                
                .ai-message.user {
                    background-color: #e3f2fd;
                    margin-left: auto;
                    text-align: right;
                }
                
                .ai-message.ai-response {
                    background-color: #f5f5f5;
                    margin-right: auto;
                }
            `;
            document.head.appendChild(style);
        }
    },

    /**
     * Send message to AI assistant
     */
    sendAIMessage: () => {
        const input = document.getElementById('aiInput');
        const message = input.value.trim();
        const chat = document.getElementById('aiChat');
        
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
            const aiResponse = AdminDashboard.generateAIResponse(message);
            const aiMsg = document.createElement('div');
            aiMsg.className = 'ai-message ai-response';
            aiMsg.innerHTML = `<strong>Asisten AI:</strong> ${aiResponse}`;
            chat.appendChild(aiMsg);
            
            // Scroll to bottom
            chat.scrollTop = chat.scrollHeight;
        }, 1000);
    },

    /**
     * Generate AI response (simulated)
     */
    generateAIResponse: (message) => {
        const lowerMessage = message.toLowerCase();
        
        if (lowerMessage.includes('gejala') && (lowerMessage.includes('demam') || lowerMessage.includes('batuk'))) {
            return "Berdasarkan gejala yang Anda sebutkan, mungkin disebabkan oleh infeksi virus atau bakteri. Saran awal: istirahat cukup, minum air putih, dan pantau suhu tubuh. Jika demam >38.5°C atau berlangsung >3 hari, disarankan konsultasi dokter.";
        } else if (lowerMessage.includes('obat') && lowerMessage.includes('paracetamol')) {
            return "Paracetamol adalah obat penurun panas dan pereda nyeri. Dosis dewasa umumnya 500-1000mg setiap 4-6 jam, maksimal 4000mg per hari. Jangan dikonsumsi bersama alkohol dan hati-hati jika ada gangguan hati.";
        } else if (lowerMessage.includes('darah') && lowerMessage.includes('tinggi')) {
            return "Hipertensi (tekanan darah tinggi) memerlukan penanganan medis. Rekomendasi gaya hidup: kurangi garam, olahraga teratur, hindari stres, dan batasi alkohol. Monitoring tekanan darah rutin dan konsultasi dokter untuk pengobatan.";
        } else if (lowerMessage.includes('diabetes')) {
            return "Diabetes tipe 2 memerlukan manajemen yang komprehensif: monitoring gula darah rutin, diet rendah gula dan karbohidrat, olahraga teratur, dan pengobatan sesuai resep dokter. Periksa kadar HbA1c setiap 3-6 bulan.";
        } else {
            const responses = [
                "Saya memahami pertanyaan Anda. Untuk informasi medis yang akurat, disarankan konsultasi langsung dengan tenaga medis.",
                "Sebagai asisten AI, saya memberikan informasi umum. Untuk diagnosis dan pengobatan, harap konsultasi dengan dokter.",
                "Pertanyaan Anda dicatat. Informasi lebih lanjut akan dikembangkan dalam update sistem mendatang.",
                "Sistem AI kami sedang belajar untuk memberikan jawaban yang lebih spesifik. Untuk saat ini, konsultasikan dengan dokter untuk kepastian medis."
            ];
            return responses[Math.floor(Math.random() * responses.length)];
        }
    },

    /**
     * Open AI diagnosis tool
     */
    openAIDiagnosis: () => {
        const modal = document.getElementById('modalOverlay');
        const modalBody = modal.querySelector('.modal-body');
        
        modalBody.innerHTML = `
            <div style="max-width: 600px;">
                <h3 style="margin-bottom: 1rem;">Diagnosis AI - Analisis Gejala</h3>
                <p style="margin-bottom: 1.5rem; color: var(--gray);">Masukkan gejala yang dialami pasien untuk analisis awal oleh AI.</p>
                
                <form id="diagnosisForm">
                    <div class="form-group">
                        <label class="form-label">Gejala Utama</label>
                        <textarea id="symptoms" class="form-control" rows="3" placeholder="Contoh: Demam 3 hari, batuk kering, sakit kepala..."></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Durasi Gejala</label>
                        <select id="duration" class="form-select">
                            <option value="">Pilih durasi</option>
                            <option value="<24">Kurang dari 24 jam</option>
                            <option value="1-3">1-3 hari</option>
                            <option value="4-7">4-7 hari</option>
                            <option value=">7">Lebih dari 7 hari</option>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Gejala Tambahan</label>
                        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.5rem;">
                            <label style="display: flex; align-items: center; gap: 8px;">
                                <input type="checkbox" name="additional" value="mual"> Mual
                            </label>
                            <label style="display: flex; align-items: center; gap: 8px;">
                                <input type="checkbox" name="additional" value="pusing"> Pusing
                            </label>
                            <label style="display: flex; align-items: center; gap: 8px;">
                                <input type="checkbox" name="additional" value="lemah"> Lemah
                            </label>
                            <label style="display: flex; align-items: center; gap: 8px;">
                                <input type="checkbox" name="additional" value="sesak"> Sesak napas
                            </label>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Riwayat Penyakit</label>
                        <textarea id="history" class="form-control" rows="2" placeholder="Riwayat penyakit yang diketahui..."></textarea>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn-secondary modal-close">Batal</button>
                        <button type="submit" class="btn-primary">
                            <i class="fas fa-robot"></i> Analisis dengan AI
                        </button>
                    </div>
                </form>
                
                <div id="diagnosisResult" style="display: none; margin-top: 2rem; padding: 1rem; background: #f0f9ff; border-radius: var(--border-radius);">
                    <h4>Hasil Analisis AI</h4>
                    <div id="resultContent"></div>
                </div>
            </div>
        `;
        
        modal.classList.remove('hidden');
        
        // Form submission
        document.getElementById('diagnosisForm').addEventListener('submit', (e) => {
            e.preventDefault();
            
            // Simulate AI analysis
            const symptoms = document.getElementById('symptoms').value;
            const duration = document.getElementById('duration').value;
            
            const possibleDiagnoses = [
                "Infeksi Saluran Pernapasan Atas (ISPA) - Rekomendasi: Istirahat, cairan cukup, monitoring suhu",
                "Influenza - Rekomendasi: Antiviral jika <48 jam, istirahat, paracetamol untuk demam",
                "COVID-19 suspect - Rekomendasi: Tes PCR, isolasi mandiri, monitoring saturasi oksigen",
                "Tifus Abdominalis - Rekomendasi: Tes Widal, antibiotik sesuai resep, diet lunak"
            ];
            
            const randomDiagnosis = possibleDiagnoses[Math.floor(Math.random() * possibleDiagnoses.length)];
            
            const resultContent = `
                <p><strong>Analisis AI berdasarkan gejala:</strong></p>
                <p>"${symptoms}"</p>
                <p><strong>Kemungkinan Diagnosis:</strong> ${randomDiagnosis}</p>
                <p><strong>Tingkat Kecocokan AI:</strong> ${Math.floor(Math.random() * 30) + 70}%</p>
                <p><strong>Rekomendasi:</strong></p>
                <ul>
                    <li>Monitoring gejala 24-48 jam ke depan</li>
                    <li>Jika demam >39°C atau gejala memburuk, segera ke fasilitas kesehatan</li>
                    <li>Pertimbangkan tes laboratorium untuk konfirmasi</li>
                </ul>
                <p style="color: var(--danger); font-size: 0.9rem; margin-top: 1rem;">
                    <i class="fas fa-exclamation-triangle"></i> <strong>Peringatan:</strong> Hasil ini hanya analisis AI awal. Konsultasi dengan dokter diperlukan untuk diagnosis dan pengobatan yang tepat.
                </p>
            `;
            
            document.getElementById('resultContent').innerHTML = resultContent;
            document.getElementById('diagnosisResult').style.display = 'block';
            
            // Save to medical records
            const user = Utils.getCurrentUser();
            if (user) {
                const analysisRecord = {
                    id: Utils.generateId('analysis_'),
                    userId: user.id,
                    symptoms,
                    duration,
                    aiDiagnosis: randomDiagnosis,
                    confidence: Math.floor(Math.random() * 30) + 70,
                    createdAt: new Date().toISOString()
                };
                
                // Save to localStorage
                const analyses = JSON.parse(localStorage.getItem('aiAnalyses') || '[]');
                analyses.push(analysisRecord);
                localStorage.setItem('aiAnalyses', JSON.stringify(analysisRecord));
            }
        });
        
        // Close modal handlers
        modal.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        });
    },

    /**
     * Open drug interaction checker
     */
    openDrugInteraction: () => {
        alert('Fitur Cek Interaksi Obat:\n\n1. Masukkan nama obat yang dikonsumsi\n2. Sistem AI akan memeriksa interaksi\n3. Hasil: tingkat risiko dan rekomendasi\n\nFitur ini dalam pengembangan dan akan tersedia di update berikutnya.');
    },

    /**
     * Open data analysis
     */
    openDataAnalysis: () => {
        alert('Fitur Analisis Data Medis:\n\n• Analisis tren penyakit per musim\n• Pola kunjungan pasien\n• Efektivitas pengobatan\n• Prediksi outbreak\n\nDashboard analytics lengkap akan tersedia di versi premium.');
    }
};

// Initialize when script loads
AdminDashboard.init();