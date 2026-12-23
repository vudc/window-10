export interface SettingsSection {
    id: string
    title: string
    group: string
    icon: string
}

export const SETTINGS_SECTIONS: SettingsSection[] = [
    { id: 'display', title: 'Display', group: 'System', icon: 'monitor' },
    { id: 'sound', title: 'Sound', group: 'System', icon: 'volume' },
    { id: 'notifications', title: 'Notifications & actions', group: 'System', icon: 'message' },
    { id: 'storage', title: 'Storage', group: 'System', icon: 'save' },
    { id: 'multitasking', title: 'Multitasking', group: 'System', icon: 'taskView' },
    { id: 'about', title: 'About', group: 'System', icon: 'info' },
    { id: 'background', title: 'Background', group: 'Personalization', icon: 'picture' },
    { id: 'colors', title: 'Colors', group: 'Personalization', icon: 'brush' },
    { id: 'taskbar', title: 'Taskbar', group: 'Personalization', icon: 'taskView' },
    { id: 'network', title: 'Wi-Fi & airplane mode', group: 'Network & Internet', icon: 'wifi' },
    { id: 'time', title: 'Date & time', group: 'Time & Language', icon: 'clock' }
]
