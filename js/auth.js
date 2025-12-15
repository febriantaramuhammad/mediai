/**
 * Authentication Module for MediAI System
 * Handles user registration, login, and session management
 */

const Auth = {
    /**
     * Initialize authentication system
     */
    init: () => {
        // Ensure users array exists in localStorage
        if (!localStorage.getItem('users')) {
            localStorage.setItem('users', JSON.stringify([]));
        }
        
        // Auto-redirect if logged in
        if (Utils.isLoggedIn()) {
            Utils.redirectByRole();
        }
    },

    /**
     * Register new user
     */
    register: async (fullName, email, password, role) => {
        // Validate inputs
        if (!fullName || !email || !password || !role) {
            throw new Error('Semua field harus diisi');
        }

        if (!Utils.validateEmail(email)) {
            throw new Error('Format email tidak valid');
        }

        const passwordError = Utils.validatePassword(password);
        if (passwordError) {
            throw new Error(passwordError);
        }

        // Check if user already exists
        const users = JSON.parse(localStorage.getItem('users'));
        const existingUser = users.find(user => user.email === email);
        
        if (existingUser) {
            throw new Error('Email sudah terdaftar');
        }

        // Create new user
        const newUser = {
            id: Utils.generateId('user_'),
            fullName,
            email,
            password: btoa(password), // Simple encoding (in production, use proper hashing)
            role,
            createdAt: new Date().toISOString(),
            isActive: true,
            profile: {
                phone: '',
                address: '',
                specialization: role === 'admin' ? 'Umum' : '',
                bio: ''
            }
        };

        // Save user
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));

        // Log registration
        console.log(`User registered: ${email} (${role})`);
        
        return true;
    },

    /**
     * Login user
     */
    login: async (email, password, remember = false) => {
        // Validate inputs
        if (!email || !password) {
            throw new Error('Email dan password harus diisi');
        }

        // Find user
        const users = JSON.parse(localStorage.getItem('users'));
        const user = users.find(u => u.email === email && u.isActive);
        
        if (!user) {
            throw new Error('Email atau password salah');
        }

        // Check password (simple base64 decode)
        if (btoa(password) !== user.password) {
            throw new Error('Email atau password salah');
        }

        // Create session
        const sessionUser = {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            profile: user.profile,
            lastLogin: new Date().toISOString()
        };

        // Save session
        localStorage.setItem('currentUser', JSON.stringify(sessionUser));
        
        if (remember) {
            // Store in sessionStorage for longer session
            sessionStorage.setItem('rememberedUser', email);
        }

        // Log login
        console.log(`User logged in: ${email} (${user.role})`);
        
        return true;
    },

    /**
     * Get current user from session
     */
    getCurrentUser: () => {
        return Utils.getCurrentUser();
    },

    /**
     * Logout user
     */
    logout: () => {
        Utils.logout();
    },

    /**
     * Update user profile
     */
    updateProfile: async (userId, updates) => {
        const users = JSON.parse(localStorage.getItem('users'));
        const userIndex = users.findIndex(u => u.id === userId);
        
        if (userIndex === -1) {
            throw new Error('User tidak ditemukan');
        }

        // Update user
        users[userIndex] = { ...users[userIndex], ...updates };
        localStorage.setItem('users', JSON.stringify(users));

        // Update current session if it's the same user
        const currentUser = Utils.getCurrentUser();
        if (currentUser && currentUser.id === userId) {
            localStorage.setItem('currentUser', JSON.stringify({
                ...currentUser,
                ...updates
            }));
        }

        Utils.showNotification('Profil berhasil diperbarui', 'success');
        return true;
    },

    /**
     * Change password
     */
    changePassword: async (userId, currentPassword, newPassword) => {
        const users = JSON.parse(localStorage.getItem('users'));
        const userIndex = users.findIndex(u => u.id === userId);
        
        if (userIndex === -1) {
            throw new Error('User tidak ditemukan');
        }

        // Verify current password
        if (btoa(currentPassword) !== users[userIndex].password) {
            throw new Error('Password saat ini salah');
        }

        // Validate new password
        const passwordError = Utils.validatePassword(newPassword);
        if (passwordError) {
            throw new Error(passwordError);
        }

        // Update password
        users[userIndex].password = btoa(newPassword);
        localStorage.setItem('users', JSON.stringify(users));

        Utils.showNotification('Password berhasil diubah', 'success');
        return true;
    }
};