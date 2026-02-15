/* ===================================================================
   DISCORD CLONE – APPLICATION LOGIC
   Vanilla JS SPA with custom Router, Store, and Component System
   =================================================================== */

// ─── UTILITIES ───
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const html = (strings, ...values) => String.raw({ raw: strings }, ...values);
const uuid = () => Math.random().toString(36).substr(2, 9);
const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// ─── MOCK DATA ───
const MOCK_DATA = {
    user: {
        id: 'u1', username: 'iyad', discriminator: '0001', avatar: '', status: 'online',
        email: 'iyad@example.com', createdAt: '2026-01-01'
    },
    servers: [
        {
            id: 's1', name: 'Gaming Lounge', icon: '', pill: 0, channels: [
                { id: 'c1', name: 'general', type: 'text', category: 'TEXT CHANNELS' },
                { id: 'c2', name: 'announcements', type: 'text', category: 'TEXT CHANNELS', unread: 3 },
                { id: 'c3', name: 'memes', type: 'text', category: 'TEXT CHANNELS' },
                { id: 'v1', name: 'Lounge', type: 'voice', category: 'VOICE CHANNELS', users: [] },
                {
                    id: 'v2', name: 'Gaming', type: 'voice', category: 'VOICE CHANNELS', users: [
                        { id: 'u2', username: 'Alex', avatar: '' }, { id: 'u3', username: 'Sarah', avatar: '' }
                    ]
                }
            ]
        },
        {
            id: 's2', name: 'Dev Community', icon: '', pill: 0, channels: [
                { id: 'c4', name: 'coding-help', type: 'text', category: 'GENERAL' },
                { id: 'c5', name: 'showcase', type: 'text', category: 'GENERAL' },
                { id: 'v3', name: 'Meeting Room', type: 'voice', category: 'VOICE' }
            ]
        },
        {
            id: 's3', name: 'Music Fanatics', icon: '', pill: 0, channels: [
                { id: 'c6', name: 'music-discussion', type: 'text', category: 'MUSIC' },
                { id: 'v4', name: 'Listening Party', type: 'voice', category: 'VOICE' }
            ]
        }
    ],
    members: [
        { id: 'u1', username: 'iyad', status: 'online', role: 'Owner', color: '#ed4245' },
        { id: 'u2', username: 'Alex', status: 'online', activity: 'Playing Valorant', role: 'Admin', color: '#57f287' },
        { id: 'u3', username: 'Sarah', status: 'idle', activity: 'Visual Studio Code', role: 'Member', color: '#fee75c' },
        { id: 'u4', username: 'Jordan', status: 'dnd', activity: 'Spotify', role: 'Member', color: '#eb459e' },
        { id: 'u5', username: 'Dave', status: 'offline', role: 'Member', color: '#99aab5' }
    ],
    friends: [
        { id: 'u2', username: 'Alex', status: 'online', activity: 'Playing Valorant' },
        { id: 'u3', username: 'Sarah', status: 'idle', activity: 'Visual Studio Code' },
        { id: 'u5', username: 'Dave', status: 'offline', activity: '' }
    ],
    messages: {
        'c1': [
            { id: 'm1', userId: 'u2', content: 'Welcome everyone to the new server layout! 🎉', time: '10:00 AM', reactions: { '🎉': 3 } },
            { id: 'm2', userId: 'u3', content: 'Love the dark theme implementation.', time: '10:05 AM', reactions: {} },
            { id: 'm3', userId: 'u1', content: 'Thanks! Let me know if you find any bugs.', time: '10:15 AM', reactions: { '👍': 2 } }
        ],
        'c2': [
            { id: 'm4', userId: 'u2', content: '**ANNOUNCEMENT**\nServer maintenance scheduled for tonight.', time: 'Yesterday', reactions: {} }
        ]
    }
};

// ─── STATE STORE ───
const Store = {
    state: {
        theme: 'dark',
        route: 'login', // login, register, app
        activeServerId: 's1',
        activeChannelId: 'c1',
        activeVoiceId: null,
        currentUser: null,
        isTyping: false,
        settingsOpen: false,
        modal: null, // 'create-server', 'profile', etc.
        voiceConnected: false,
        sidebarCollapsed: false
    },
    subscribers: [],

    subscribe(callback) {
        this.subscribers.push(callback);
    },

    setState(newState) {
        this.state = { ...this.state, ...newState };
        this.subscribers.forEach(cb => cb(this.state));
        this.persist();
    },

    init() {
        const saved = localStorage.getItem('discord_clone_state');
        if (saved) {
            const parsed = JSON.parse(saved);
            // Only restore non-transient state
            this.state.theme = parsed.theme || 'dark';
            this.state.currentUser = parsed.currentUser || null;
            if (this.state.currentUser) this.state.route = 'app';
        }
        document.documentElement.setAttribute('data-theme', this.state.theme);
    },

    persist() {
        localStorage.setItem('discord_clone_state', JSON.stringify({
            theme: this.state.theme,
            currentUser: this.state.currentUser
        }));
        document.documentElement.setAttribute('data-theme', this.state.theme);
    }
};

// ─── SOCKET SIMULATION ───
const Socket = {
    emit(event, data) {
        console.log(`[Socket] Emit: ${event}`, data);
        // Simulate response delay
        setTimeout(() => {
            if (event === 'sendMessage') {
                const { channelId, content } = data;
                const msg = {
                    id: uuid(),
                    userId: Store.state.currentUser.id,
                    content,
                    time: now(),
                    reactions: {}
                };
                if (!MOCK_DATA.messages[channelId]) MOCK_DATA.messages[channelId] = [];
                MOCK_DATA.messages[channelId].push(msg);
                App.renderChat(); // Force re-render chat
            }
        }, 100);
    }
};

// ─── COMPONENTS ───

const Components = {
    Icon(path, size = 24) {
        return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><path fill="currentColor" d="${path}"></path></svg>`;
    },

    // Auth Pages
    Login() {
        return html`
            <div class="auth-page">
                <div class="auth-bg-animation"></div>
                <div class="auth-card">
                    <h1>Welcome back!</h1>
                    <p class="auth-subtitle">We're so excited to see you again!</p>
                    <form onsubmit="App.handleLogin(event)">
                        <div class="form-group">
                            <label>Email <span class="required">*</span></label>
                            <input type="email" class="form-input" required value="iyad@example.com">
                        </div>
                        <div class="form-group">
                            <label>Password <span class="required">*</span></label>
                            <input type="password" class="form-input" required value="password">
                            <button type="button" class="auth-link" style="font-size:12px; margin-top:4px">Forgot your password?</button>
                        </div>
                        <button type="submit" class="btn-primary">Log In</button>
                        <div class="auth-footer">
                            Need an account? <button type="button" class="auth-link" onclick="Store.setState({route:'register'})">Register</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    },

    Register() {
        return html`
            <div class="auth-page">
                <div class="auth-bg-animation"></div>
                <div class="auth-card">
                    <h1>Create an account</h1>
                    <form onsubmit="App.handleRegister(event)">
                        <div class="form-group">
                            <label>Email <span class="required">*</span></label>
                            <input type="email" class="form-input" required>
                        </div>
                        <div class="form-group">
                            <label>Username <span class="required">*</span></label>
                            <input type="text" class="form-input" required>
                        </div>
                        <div class="form-group">
                            <label>Password <span class="required">*</span></label>
                            <input type="password" class="form-input" required>
                        </div>
                        <button type="submit" class="btn-primary">Continue</button>
                        <div class="auth-footer">
                            <button type="button" class="auth-link" onclick="Store.setState({route:'login'})">Already have an account?</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    },

    // Main App Layout
    AppLayout() {
        const { activeServerId, sidebarCollapsed } = Store.state;
        const server = MOCK_DATA.servers.find(s => s.id === activeServerId) || MOCK_DATA.servers[0];

        return html`
            <div class="app-layout">
                ${this.ServerList()}
                ${this.ChannelSidebar(server)}
                ${server.id === 'friends' ? this.FriendsPage() : this.ChatArea(server)}
                ${server.id !== 'friends' ? this.MemberList() : ''}
                ${Store.state.settingsOpen ? this.SettingsPage() : ''}
                ${Store.state.modal ? this.Modal() : ''}
            </div>
            <div class="mobile-hamburger" onclick="App.toggleSidebar()">
                ${this.Icon('M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z')}
            </div>
            <div class="mobile-overlay ${sidebarCollapsed ? '' : 'hidden'}" onclick="App.toggleSidebar()"></div>
        `;
    },

    ServerList() {
        const { activeServerId } = Store.state;
        return html`
            <nav class="server-list">
                <div class="server-item home ${activeServerId === 'friends' ? 'active' : ''}" 
                     onclick="Store.setState({activeServerId: 'friends'})" title="Direct Messages">
                    ${this.Icon('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm-1-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z')}
                    <div class="server-pill"></div>
                </div>
                <div class="server-separator"></div>
                ${MOCK_DATA.servers.map(s => html`
                    <div class="server-item ${activeServerId === s.id ? 'active' : ''}" 
                         onclick="Store.setState({activeServerId: '${s.id}'})" title="${s.name}">
                         ${s.icon ? `<img src="${s.icon}" alt="${s.name}">` : `<div class="server-letter">${s.name.substring(0, 2)}</div>`}
                         <div class="server-pill"></div>
                    </div>
                `).join('')}
                <div class="server-item server-add" onclick="Store.setState({modal: 'create-server'})" title="Add a Server">
                    ${this.Icon('M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z')}
                    <div class="server-pill"></div>
                </div>
                <div class="server-item server-explore" title="Explore Public Servers">
                    ${this.Icon('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-5.5-2.5l7.51-3.49L17.5 6.5 9.99 9.99 6.5 17.5zm5.5-6.6c.61 0 1.1.49 1.1 1.1s-.49 1.1-1.1 1.1-1.1-.49-1.1-1.1.49-1.1 1.1-1.1z')}
                    <div class="server-pill"></div>
                </div>
            </nav>
        `;
    },

    ChannelSidebar(server) {
        if (!server || server.id === 'friends') return ''; // Handle DM view separately if implemented

        const { activeChannelId, voiceConnected } = Store.state;
        const categories = [...new Set(server.channels.map(c => c.category))];

        return html`
            <aside class="channel-sidebar">
                <header class="server-header" onclick="Store.setState({settingsOpen: true})"> <!-- Quick access to settings for now -->
                    <h2>${server.name}</h2>
                    ${this.Icon('M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z', 20)}
                </header>
                <div class="channel-list">
                    ${categories.map(cat => html`
                        <div class="channel-category">
                            <div class="category-header">
                                ${this.Icon('M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z', 12)}
                                <span>${cat}</span>
                            </div>
                            ${server.channels.filter(c => c.category === cat).map(c => html`
                                <div class="channel-item ${activeChannelId === c.id ? 'active' : ''}" 
                                     onclick="App.selectChannel('${c.id}', '${c.type}')">
                                    <div class="ch-icon">${c.type === 'voice' ? this.Icon('M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z', 18) : this.Icon('M5.88 21.75l1.06-1.06h-4.31l-1.06-1.06 9-9.37 1.06.56L10.94 11h4.12l.5 1-4.62 10.56-.42.19z#', 18)}</div>
                                    <span class="ch-name">${c.name}</span>
                                    ${c.unread ? `<div class="unread-badge">${c.unread}</div>` : ''}
                                </div>
                                ${c.type === 'voice' && c.users.length > 0 ? html`
                                    <div class="voice-users-list">
                                        ${c.users.map(u => html`
                                            <div class="voice-user-item">
                                                <div class="mini-av" style="background:${u.id === 'u2' ? '#57f287' : '#eb459e'}">${u.username[0]}</div>
                                                <span>${u.username}</span>
                                            </div>
                                        `).join('')}
                                    </div>
                                ` : ''}
                            `).join('')}
                        </div>
                    `).join('')}
                </div>
                ${voiceConnected ? this.VoicePanel() : ''}
                ${this.UserPanel()}
            </aside>
        `;
    },

    VoicePanel() {
        return html`
            <div class="voice-panel">
                <div class="voice-panel-header">
                    <div class="vp-connected">Voice Connected</div>
                    <div class="vp-channel">General / Gaming Lounge</div>
                </div>
                <div class="voice-panel-btns">
                    <button class="voice-btn disconnect" onclick="Store.setState({voiceConnected: false})">
                        ${this.Icon('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm-1-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z')}
                        Disconnect
                    </button>
                </div>
            </div>
        `;
    },

    UserPanel() {
        const user = Store.state.currentUser || MOCK_DATA.user;
        return html`
            <div class="user-panel">
                <div class="user-panel-info" onclick="Store.setState({modal: 'profile'})">
                    <div class="avatar-wrapper">
                        <div class="avatar-circle" style="background:#5865F2">${user.username[0]}</div>
                        <div class="status-indicator ${user.status}"></div>
                    </div>
                    <div class="user-panel-text">
                        <span class="user-panel-name">${user.username}</span>
                        <span class="user-panel-status">#${user.discriminator}</span>
                    </div>
                </div>
                <div class="user-panel-btns">
                    <button class="panel-btn" title="Mute">${this.Icon('M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z', 20)}</button>
                    <button class="panel-btn" title="Deafen">${this.Icon('M12 3v9.28c-.47-.17-.97-.28-1.5-.28-2.48 0-4.5 2.02-4.5 4.5S8.02 21 10.5 21c2.31 0 4.2-1.75 4.45-4H15V6h4V3h-7z', 20)}</button>
                    <button class="panel-btn" title="Settings" onclick="Store.setState({settingsOpen: true})">${this.Icon('M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.04 7.04 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22l-1.92 3.32c-.12.22-.07.49.12.61l2.03 1.58c-.05.3-.07.63-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.26.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.49-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z', 20)}</button>
                </div>
            </div>
        `;
    },

    ChatArea(server) {
        const { activeChannelId } = Store.state;
        const channel = server.channels.find(c => c.id === activeChannelId) || server.channels[0];
        const messages = MOCK_DATA.messages[channel.id] || [];

        return html`
            <main class="chat-area">
                <header class="chat-header">
                    <div class="chat-header-left">
                        <div class="ch-hash">${this.Icon('M5.88 21.75l1.06-1.06h-4.31l-1.06-1.06 9-9.37 1.06.56L10.94 11h4.12l.5 1-4.62 10.56-.42.19z#', 24)}</div>
                        <h3>${channel.name}</h3>
                        <div class="header-divider"></div>
                        <span class="chat-header-topic">Welcome to the ${channel.name} channel!</span>
                    </div>
                    <div class="chat-header-right">
                        <div class="header-icon-btn" title="Notification Settings">${this.Icon('M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z')}</div>
                        <div class="header-icon-btn" title="Pinned Messages">${this.Icon('M16 9V4l1 1-1-4-1 4-1-1v5l-4 4 1 1-1 1-4-4 1-1 1-1-4-4v5l-1 1-1-1 1-4 1-1v5z')}</div> <!-- Simplified pin icon -->
                        <div class="header-icon-btn active" title="Member List">${this.Icon('M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z')}</div>
                        <div class="header-search">
                            <input type="text" placeholder="Search">
                            ${this.Icon('M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z')}
                        </div>
                    </div>
                </header>

                <div class="messages-scroll" id="messages-container">
                    <div class="channel-welcome">
                        <div class="welcome-hash">${this.Icon('M5.88 21.75l1.06-1.06h-4.31l-1.06-1.06 9-9.37 1.06.56L10.94 11h4.12l.5 1-4.62 10.56-.42.19z#', 68)}</div>
                        <h1>Welcome to #${channel.name}!</h1>
                        <p>This is the start of the #${channel.name} channel.</p>
                    </div>
                    
                    ${messages.map(m => {
            const user = MOCK_DATA.members.find(u => u.id === m.userId) || MOCK_DATA.user;
            return html`
                            <div class="msg-group">
                                <div class="msg-av" style="background:${user.color}">${user.username[0]}</div>
                                <div class="msg-body">
                                    <div class="msg-head">
                                        <span class="msg-name" style="color:${user.color}">${user.username}</span>
                                        ${m.userId === 'u1' ? '<span class="msg-bot-tag">OWNER</span>' : ''}
                                        <span class="msg-time">${m.time}</span>
                                    </div>
                                    <div class="msg-text">${m.content}</div>
                                    ${Object.keys(m.reactions).length > 0 ? html`
                                        <div class="msg-reactions">
                                            ${Object.entries(m.reactions).map(([emoji, count]) => html`
                                                <div class="msg-react"><span>${emoji}</span> <span>${count}</span></div>
                                            `).join('')}
                                        </div>
                                    ` : ''}
                                </div>
                            </div>
                        `;
        }).join('')}
                    <div id="messages-end"></div>
                </div>

                <div class="msg-input-area">
                    <div class="msg-input-wrap">
                        <button class="input-action">${this.Icon('M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z')}</button>
                        <input type="text" class="msg-input" placeholder="Message #${channel.name}" onkeydown="App.handleMessageInput(event, '${channel.id}')">
                        <div class="input-right">
                            <button class="input-action">${this.Icon('M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9s.67 1.5 1.5 1.5zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z')}</button>
                        </div>
                    </div>
                </div>
            </main>
        `;
    },

    MemberList() {
        return html`
            <aside class="member-list">
                <div class="member-cat"><span>ONLINE — 4</span></div>
                ${MOCK_DATA.members.map(m => html`
                    <div class="member-item ${m.status === 'offline' ? 'is-offline' : ''}">
                        <div class="avatar-wrapper">
                            <div class="avatar-circle" style="background:${m.color}">${m.username[0]}</div>
                            <div class="status-indicator ${m.status}"></div>
                        </div>
                        <div class="m-info">
                            <span class="m-name" style="color:${m.color}">${m.username}</span>
                            ${m.activity ? `<span class="m-activity">${m.activity}</span>` : ''}
                        </div>
                    </div>
                `).join('')}
            </aside>
        `;
    },

    SettingsPage() {
        return html`
            <div class="settings-page">
                <nav class="settings-nav">
                    <div class="settings-nav-label">User Settings</div>
                    <div class="settings-nav-item active">My Account</div>
                    <div class="settings-nav-item">Profiles</div>
                    <div class="settings-nav-sep"></div>
                    <div class="settings-nav-label">App Settings</div>
                    <div class="settings-nav-item">Appearance</div>
                    <div class="settings-nav-item">Accessibility</div>
                    <div class="settings-nav-item">Voice & Video</div>
                    <div class="settings-nav-sep"></div>
                    <div class="settings-nav-item settings-nav-danger" onclick="App.logout()">Log Out</div>
                </nav>
                <div class="settings-content">
                    <div class="settings-close" onclick="Store.setState({settingsOpen: false})">
                        ${this.Icon('M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z')}
                    </div>
                    <div class="settings-section">
                        <h2>My Account</h2>
                        <div class="settings-card">
                            <div class="profile-banner" style="background-color: #5865F2; height: 100px;"></div>
                            <div class="profile-info">
                                <div class="profile-avatar-large" style="background:#5865F2">I</div>
                                <h3>USERNAME</h3>
                                <p>${Store.state.currentUser.username} <span style="color:#b9bbbe">#${Store.state.currentUser.discriminator || '0001'}</span></p>
                                <br>
                                <h3>EMAIL</h3>
                                <p>${Store.state.currentUser.email}</p>
                            </div>
                        </div>
                    </div>
                    <div class="settings-section">
                        <h2>Appearance</h2>
                        <div class="settings-row">
                            <label>Theme</label>
                        </div>
                        <div class="theme-card">
                            <div class="theme-option ${Store.state.theme === 'dark' ? 'active' : ''}" onclick="Store.setState({theme: 'dark'})">
                                <div class="theme-preview dark-preview"></div>
                                <span>Dark</span>
                            </div>
                            <div class="theme-option ${Store.state.theme === 'light' ? 'active' : ''}" onclick="Store.setState({theme: 'light'})">
                                <div class="theme-preview light-preview"></div>
                                <span>Light</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    Modal() {
        const { modal } = Store.state;
        let content = '';

        if (modal === 'create-server') {
            content = html`
                <div class="modal-header">
                    <h2>Create a Server</h2>
                    <p>Your server is where you and your friends hang out. Make yours and start talking.</p>
                </div>
                <div class="modal-body">
                    <div class="server-icon-upload">
                        ${this.Icon('M12 9v6m-3-3h6', 24)}
                        UPLOAD
                    </div>
                    <div class="form-group">
                        <label>SERVER NAME</label>
                        <input type="text" class="form-input" value="${Store.state.currentUser.username}'s server">
                    </div>
                    <p style="font-size:12px; color:var(--text-muted)">By creating a server, you agree to our Community Guidelines.</p>
                </div>
                <div class="modal-footer">
                    <button class="btn-cancel" onclick="Store.setState({modal: null})">Back</button>
                    <button class="btn-submit" onclick="App.createServer()">Create</button>
                </div>
            `;
        }

        if (modal === 'profile') {
            const user = Store.state.currentUser;
            content = html`
                <div class="profile-banner"></div>
                <div style="padding: 0 16px;">
                    <div class="profile-avatar-large" style="background:#5865F2; bottom:auto; margin-top:-40px; position:relative;">${user.username[0]}</div>
                    <h2 style="margin-top:8px; color:var(--header-primary)">${user.username}</h2>
                    <div class="status-selector">
                        <div class="status-option ${user.status === 'online' ? 'active' : ''}" onclick="App.setStatus('online')">
                            <div class="status-indicator online" style="position:static; border:none;"></div> Online
                        </div>
                        <div class="status-option ${user.status === 'idle' ? 'active' : ''}" onclick="App.setStatus('idle')">
                            <div class="status-indicator idle" style="position:static; border:none;"></div> Idle
                        </div>
                        <div class="status-option ${user.status === 'dnd' ? 'active' : ''}" onclick="App.setStatus('dnd')">
                            <div class="status-indicator dnd" style="position:static; border:none;"></div> Do Not Disturb
                        </div>
                        <div class="status-option ${user.status === 'offline' ? 'active' : ''}" onclick="App.setStatus('offline')">
                            <div class="status-indicator offline" style="position:static; border:none;"></div> Invisible
                        </div>
                    </div>
                </div>
                <div class="modal-footer" style="margin-top:16px;">
                    <button class="btn-submit" style="width:100%" onclick="Store.setState({modal: null})">Done</button>
                </div>
            `;
        }

        return html`
            <div class="modal-overlay">
                <div class="modal" id="modal-container">
                    ${content}
                </div>
            </div>
        `;
    }
};

// ─── APP LOGIC ───
const App = {
    init() {
        Store.init();
        Store.subscribe(this.render.bind(this));

        // Listeners
        window.onclick = (e) => {
            if (e.target.classList.contains('mobile-overlay')) this.toggleSidebar();
            if (e.target.classList.contains('modal-overlay')) Store.setState({ modal: null });
        };

        this.render();
    },

    render() {
        const { route } = Store.state;
        const app = document.getElementById('app');

        let view;
        if (route === 'login') view = Components.Login();
        else if (route === 'register') view = Components.Register();
        else if (route === 'app') view = Components.AppLayout();

        app.innerHTML = view;

        // Scroll chat to bottom if in app
        if (route === 'app') {
            const chatContainer = document.getElementById('messages-container');
            if (chatContainer) chatContainer.scrollTop = chatContainer.scrollHeight;
        }
    },

    handleLogin(e) {
        e.preventDefault();
        // Simulate API call
        setTimeout(() => {
            Store.setState({
                currentUser: MOCK_DATA.user,
                route: 'app'
            });
        }, 500);
    },

    handleRegister(e) {
        e.preventDefault();
        setTimeout(() => {
            Store.setState({
                currentUser: MOCK_DATA.user,
                route: 'app'
            });
        }, 500);
    },

    logout() {
        Store.setState({ currentUser: null, route: 'login', settingsOpen: false });
    },

    selectChannel(channelId, type) {
        if (type === 'voice') {
            Store.setState({ activeVoiceId: channelId, voiceConnected: true });
        } else {
            Store.setState({ activeChannelId: channelId });
        }
    },

    handleMessageInput(e, channelId) {
        if (e.key === 'Enter' && e.target.value.trim()) {
            Socket.emit('sendMessage', {
                channelId,
                content: e.target.value.trim()
            });
            e.target.value = '';
        }
    },

    createServer() {
        // Mock server creation
        const newServer = {
            id: uuid(),
            name: $('input[type="text"]').value,
            icon: '',
            pill: 0,
            channels: [
                { id: uuid(), name: 'general', type: 'text', category: 'TEXT CHANNELS' }
            ]
        };
        MOCK_DATA.servers.push(newServer);
        Store.setState({ activeServerId: newServer.id, modal: null });
    },

    toggleSidebar() {
        Store.setState({ sidebarCollapsed: !Store.state.sidebarCollapsed });
    },

    setStatus(status) {
        Store.setState({
            currentUser: { ...Store.state.currentUser, status }
        });
    }
};

// Boot
window.Store = Store; // For debugging
window.App = App;
document.addEventListener('DOMContentLoaded', () => App.init());
