const ICONS = {
  home: {
    viewBox: '0 0 24 24',
    path: 'M3 10.5L12 3l9 7.5v10.5a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1V10.5z',
  },
  board: {
    viewBox: '0 0 24 24',
    path: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 2v4h6V7H5zm8 0v4h6V7h-6zm-8 6v4h6v-4H5zm8 0v4h6v-4h-6z',
  },
  calendar: {
    viewBox: '0 0 24 24',
    path: 'M6 2h2v2h8V2h2a2 2 0 0 1 2 2v2H4V4a2 2 0 0 1 2-2zm12 6v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8h12zm-9 3h2v2H9v-2zm0 4h2v2H9v-2zm4-4h2v2h-2v-2zm0 4h2v2h-2v-2z',
  },
  users: {
    viewBox: '0 0 24 24',
    path: 'M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM6 19a6 6 0 0 1 12 0v1H6v-1z',
  },
  user: {
    viewBox: '0 0 24 24',
    path: 'M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  },
  notifications: {
    viewBox: '0 0 24 24',
    path: 'M12 22a2 2 0 0 0 2-2H10a2 2 0 0 0 2 2zm6-6V11c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.63 5.36 6 7.92 6 11v5l-1 1v1h14v-1l-1-1z',
  },
  analytics: {
    viewBox: '0 0 24 24',
    path: 'M5 20h14v-2H5v2zm3-4h2v-8H8v8zm4 0h2V8h-2v8zm4 0h2v-4h-2v4z',
  },
  logout: {
    viewBox: '0 0 24 24',
    path: 'M16 17l5-5-5-5v3H9v4h7v3zM4 4h8V2H4a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h8v-2H4V4z',
  },
  check: {
    viewBox: '0 0 24 24',
    path: 'M9 16.17L4.83 12 3.41 13.41 9 19l12-12L19.59 5 9 16.17z',
  },
  clipboard: {
    viewBox: '0 0 24 24',
    path: 'M16 4h-2.18C13.4 2.84 12.3 2 11 2s-2.4.84-2.82 2H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm-5 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1z',
  },
  bolt: {
    viewBox: '0 0 24 24',
    path: 'M13 2L3 14h7v8l10-12h-7z',
  },
  alert: {
    viewBox: '0 0 24 24',
    path: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 15a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm1-10h-2v7h2V7z',
  },
  chart: {
    viewBox: '0 0 24 24',
    path: 'M3 17h2v-7H3v7zm5 0h2V7H8v10zm5 0h2v-4h-2v4zm5 0h2v-9h-2v9z',
  },
  trash: {
    viewBox: '0 0 24 24',
    path: 'M6 7h12v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7zm3-3h6v2H9V4zm11 3H4v2h16V7z',
  },
  lock: {
    viewBox: '0 0 24 24',
    path: 'M17 8V6a5 5 0 0 0-10 0v2H5v14h14V8h-2zm-8-2a3 3 0 0 1 6 0v2H9V6zm8 16H7V10h10v12z',
  },
  rocket: {
    viewBox: '0 0 24 24',
    path: 'M12 2C7 2 4 5 4 10c0 4.5 2 8 8 12 6-4 8-7.5 8-12 0-5-3-8-8-8zm0 15.5c-2.75-1.5-4.5-4.25-4.5-7.5 0-.93.2-1.82.56-2.64L6 5l1.86 1.86C8.68 6.8 9.57 6.5 10.5 6.5c3.25 0 6 1.75 7.5 4.5l-5 5z',
  },
  star: {
    viewBox: '0 0 24 24',
    path: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
  },
  phone: {
    viewBox: '0 0 24 24',
    path: 'M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.11-.21 11.36 11.36 0 0 0 3.57.57 1 1 0 0 1 1 1v3.5a1 1 0 0 1-1 1A17 17 0 0 1 3 5a1 1 0 0 1 1-1H7.5a1 1 0 0 1 1 1 11.36 11.36 0 0 0 .57 3.57 1 1 0 0 1-.21 1.11l-2.24 2.11z',
  },
  chat: {
    viewBox: '0 0 24 24',
    path: 'M4 4h16v12H6.83L4 18.83V4zm2 2v8h12V6H6z',
  },
  checkCircle: {
    viewBox: '0 0 24 24',
    path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 14.5l-4.5-4.5 1.41-1.41L11 13.67l5.09-5.09L17.5 10l-6.5 6.5z',
  },
  warning: {
    viewBox: '0 0 24 24',
    path: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
  },
  close: {
    viewBox: '0 0 24 24',
    path: 'M18 6L6 18M6 6l12 12',
  },
  clock: {
    viewBox: '0 0 24 24',
    path: 'M12 7v5l3 3M12 2A10 10 0 1 0 22 12 10 10 0 0 0 12 2z',
  },
};

export default function Icon({ name, size = 20, color = 'currentColor', className = '' }) {
  const icon = ICONS[name] || ICONS['chart'];
  return (
    <svg
      viewBox={icon.viewBox}
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: 'middle' }}
    >
      <path d={icon.path} fill="none" />
    </svg>
  );
}
