import React from "react";

type P = { className?: string };
const base = {
  width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const,
};

export const IconHome = ({ className }: P) => (<svg {...base} className={className}><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" /></svg>);
export const IconTrophy = ({ className }: P) => (<svg {...base} className={className}><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0V4z" /><path d="M17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3" /></svg>);
export const IconChart = ({ className }: P) => (<svg {...base} className={className}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>);
export const IconNews = ({ className }: P) => (<svg {...base} className={className}><path d="M4 5h13v14H6a2 2 0 01-2-2V5z" /><path d="M17 9h3v8a2 2 0 01-2 2h-1M8 9h6M8 13h6" /></svg>);
export const IconUser = ({ className }: P) => (<svg {...base} className={className}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0116 0" /></svg>);
export const IconCalendar = ({ className }: P) => (<svg {...base} className={className}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>);
export const IconMoon = ({ className }: P) => (<svg {...base} className={className}><path d="M20 14A8 8 0 0110 4a8 8 0 1010 10z" /></svg>);
export const IconStar = ({ className }: P) => (<svg {...base} className={className}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" /></svg>);
export const IconLogout = ({ className }: P) => (<svg {...base} className={className}><path d="M10 4H5v16h5M15 8l5 4-5 4M20 12H9" /></svg>);
export const IconDots = ({ className }: P) => (<svg {...base} className={className}><circle cx="12" cy="5" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><circle cx="12" cy="19" r="1.6" fill="currentColor" /></svg>);