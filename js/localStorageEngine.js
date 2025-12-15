/**
 * LocalStorage Engine for MediAI System
 * Centralized data management with CRUD operations
 */

const StorageEngine = {
    // Collections definition
    collections: [
        'users',
        'appointments',
        'medicalRecords',
        'healthRecords',
        'patients',
        'shop',
        'billing',
        'payments',
        'telehealthSessions',
        'reminders',
        'templates',
        'notifications',
        'prescriptions'
    ],

    /**
     * Initialize all collections
     */
    init: () => {
        StorageEngine.collections.forEach(collection => {
            if (!localStorage.getItem(collection)) {
                localStorage.setItem(collection, JSON.stringify([]));
            }
        });
        
        // Create initial dummy data if collections are empty
        StorageEngine.createInitialData();
        
        console.log('StorageEngine initialized');
    },

    /**
     * Create initial dummy data for demonstration
     */
    createInitialData: () => {
        // Only create if collections are empty
        const appointments = JSON.parse(localStorage.getItem('appointments'));
        if (appointments.length === 0) {
            // Create sample appointments
            const sampleAppointments = [
                {
                    id: Utils.generateId('app_'),
                    patientId: 'patient_001',
                    doctorId: 'user_admin_001',
                    date: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
                    time: '10:00',
                    duration: 30,
                    type: 'Telehealth',
                    status: 'scheduled',
                    reason: 'Konsultasi umum',
                    notes: '',
                    createdAt: new Date().toISOString()
                },
                {
                    id: Utils.generateId('app_'),
                    patientId: 'patient_002',
                    doctorId: 'user_admin_001',
                    date: new Date(Date.now() + 172800000).toISOString(), // Day after tomorrow
                    time: '14:00',
                    duration: 45,
                    type: 'Kunjungan',
                    status: 'confirmed',
                    reason: 'Kontrol rutin',
                    notes: 'Bawa hasil lab',
                    createdAt: new Date().toISOString()
                }
            ];
            localStorage.setItem('appointments', JSON.stringify(sampleAppointments));

            // Create sample patients
            const samplePatients = [
                {
                    id: 'patient_001',
                    fullName: 'Budi Santoso',
                    email: 'budi@email.com',
                    phone: '08123456789',
                    dob: '1985-05-15',
                    gender: 'male',
                    bloodType: 'O+',
                    allergies: ['Penisilin'],
                    medicalHistory: ['Hipertensi'],
                    emergencyContact: {
                        name: 'Siti',
                        phone: '08198765432',
                        relationship: 'Istri'
                    },
                    insurance: 'BPJS',
                    createdAt: new Date().toISOString()
                },
                {
                    id: 'patient_002',
                    fullName: 'Sari Dewi',
                    email: 'sari@email.com',
                    phone: '08234567890',
                    dob: '1990-08-22',
                    gender: 'female',
                    bloodType: 'A+',
                    allergies: [],
                    medicalHistory: ['Diabetes Tipe 2'],
                    emergencyContact: {
                        name: 'Agus',
                        phone: '08211223344',
                        relationship: 'Suami'
                    },
                    insurance: 'Swasta',
                    createdAt: new Date().toISOString()
                }
            ];
            localStorage.setItem('patients', JSON.stringify(samplePatients));

            // Create sample shop items
            const sampleShop = [
                {
                    id: Utils.generateId('prod_'),
                    name: 'Paracetamol 500mg',
                    category: 'Obat Bebas',
                    price: 15000,
                    stock: 100,
                    description: 'Obat penurun panas dan pereda nyeri',
                    prescriptionRequired: false,
                    image: 'paracetamol.jpg'
                },
                {
                    id: Utils.generateId('prod_'),
                    name: 'Amoxicillin 500mg',
                    category: 'Antibiotik',
                    price: 25000,
                    stock: 50,
                    description: 'Antibiotik untuk infeksi bakteri',
                    prescriptionRequired: true,
                    image: 'amoxicillin.jpg'
                },
                {
                    id: Utils.generateId('prod_'),
                    name: 'Masker Medis',
                    category: 'Alat Kesehatan',
                    price: 5000,
                    stock: 200,
                    description: 'Masker sekali pakai',
                    prescriptionRequired: false,
                    image: 'masker.jpg'
                }
            ];
            localStorage.setItem('shop', JSON.stringify(sampleShop));

            // Create sample billing
            const sampleBilling = [
                {
                    id: Utils.generateId('bill_'),
                    patientId: 'patient_001',
                    appointmentId: 'app_001',
                    items: [
                        { name: 'Konsultasi', amount: 150000 },
                        { name: 'Obat', amount: 50000 }
                    ],
                    total: 200000,
                    status: 'pending',
                    dueDate: new Date(Date.now() + 604800000).toISOString(), // 7 days
                    createdAt: new Date().toISOString()
                }
            ];
            localStorage.setItem('billing', JSON.stringify(sampleBilling));
        }
    },

    /**
     * Generic CRUD operations
     */
    
    // CREATE
    create: (collection, data) => {
        if (!StorageEngine.collections.includes(collection)) {
            throw new Error(`Collection ${collection} tidak ditemukan`);
        }

        const items = JSON.parse(localStorage.getItem(collection));
        const newItem = {
            ...data,
            id: data.id || Utils.generateId(`${collection.slice(0, 3)}_`),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        items.push(newItem);
        localStorage.setItem(collection, JSON.stringify(items));
        
        console.log(`Created item in ${collection}:`, newItem.id);
        return newItem;
    },

    // READ (all)
    findAll: (collection, query = {}) => {
        if (!StorageEngine.collections.includes(collection)) {
            throw new Error(`Collection ${collection} tidak ditemukan`);
        }

        let items = JSON.parse(localStorage.getItem(collection));
        
        // Apply filters if query provided
        if (Object.keys(query).length > 0) {
            items = items.filter(item => {
                return Object.keys(query).every(key => {
                    if (Array.isArray(query[key])) {
                        return query[key].includes(item[key]);
                    }
                    return item[key] === query[key];
                });
            });
        }

        return items;
    },

    // READ (by id)
    findById: (collection, id) => {
        const items = StorageEngine.findAll(collection);
        return items.find(item => item.id === id);
    },

    // UPDATE
    update: (collection, id, updates) => {
        const items = JSON.parse(localStorage.getItem(collection));
        const index = items.findIndex(item => item.id === id);
        
        if (index === -1) {
            throw new Error(`Item dengan ID ${id} tidak ditemukan`);
        }

        items[index] = {
            ...items[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };

        localStorage.setItem(collection, JSON.stringify(items));
        
        console.log(`Updated item in ${collection}:`, id);
        return items[index];
    },

    // DELETE
    delete: (collection, id) => {
        const items = JSON.parse(localStorage.getItem(collection));
        const filteredItems = items.filter(item => item.id !== id);
        
        if (filteredItems.length === items.length) {
            throw new Error(`Item dengan ID ${id} tidak ditemukan`);
        }

        localStorage.setItem(collection, JSON.stringify(filteredItems));
        
        console.log(`Deleted item from ${collection}:`, id);
        return true;
    },

    /**
     * Specialized methods for common operations
     */
    
    // Get appointments by patient or doctor
    getAppointments: (userId, role) => {
        const appointments = StorageEngine.findAll('appointments');
        
        if (role === 'admin') {
            return appointments.filter(app => app.doctorId === userId);
        } else {
            return appointments.filter(app => app.patientId === userId);
        }
    },

    // Get patient records
    getMedicalRecords: (patientId) => {
        return StorageEngine.findAll('medicalRecords', { patientId });
    },

    // Get shop items by category
    getShopItems: (category = null) => {
        const items = StorageEngine.findAll('shop');
        
        if (category) {
            return items.filter(item => item.category === category);
        }
        
        return items;
    },

    // Get billing by patient
    getBilling: (patientId) => {
        return StorageEngine.findAll('billing', { patientId });
    },

    // Get active telehealth sessions
    getActiveSessions: () => {
        return StorageEngine.findAll('telehealthSessions')
            .filter(session => session.status === 'active');
    },

    // Get upcoming reminders
    getUpcomingReminders: (userId) => {
        const now = new Date();
        return StorageEngine.findAll('reminders', { userId })
            .filter(reminder => new Date(reminder.dateTime) > now)
            .sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
    },

    /**
     * Export data for backup
     */
    exportData: () => {
        const data = {};
        StorageEngine.collections.forEach(collection => {
            data[collection] = JSON.parse(localStorage.getItem(collection));
        });
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mediai-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        Utils.showNotification('Data berhasil diekspor', 'success');
    },

    /**
     * Import data from backup
     */
    importData: (jsonData) => {
        const data = JSON.parse(jsonData);
        
        Object.keys(data).forEach(collection => {
            if (StorageEngine.collections.includes(collection)) {
                localStorage.setItem(collection, JSON.stringify(data[collection]));
            }
        });
        
        Utils.showNotification('Data berhasil diimpor', 'success');
        return true;
    },

    /**
     * Clear all data (for testing)
     */
    clearAll: () => {
        if (confirm('Apakah Anda yakin ingin menghapus semua data? Tindakan ini tidak dapat dibatalkan.')) {
            StorageEngine.collections.forEach(collection => {
                localStorage.setItem(collection, JSON.stringify([]));
            });
            Utils.showNotification('Semua data telah dihapus', 'success');
        }
    }
};