const shapes = {
 map:'<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
 book:'<path d="M12 6C9 4 5 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-3-1-7-1-10 1zm0 0v14"/>',
 tower:'<path d="M5 21h14M7 21V4h2V2h2v3h2V2h2v2h2v17M10 21v-5a2 2 0 0 1 4 0v5M10 9v2m4-2v2"/>',
 pin:'<path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2.2"/>',
 walk:'<circle cx="14" cy="4" r="1.7"/><path d="m6 13 3-4 4-1 2 5 4 1M13 9l-2 7-4 5m5-7 3 3 1 5"/>',
 waves:'<path d="M2 8q3.3 3.5 6.7 0 3.3 3.5 6.6 0 3.4 3.5 6.7 0M2 13q3.3 3.5 6.7 0 3.3 3.5 6.6 0 3.4 3.5 6.7 0M2 18q3.3 3.5 6.7 0 3.3 3.5 6.6 0 3.4 3.5 6.7 0"/>',
 castle:'<path d="M3 21V6h2V3h2v3h2v6h6V6h2V3h2v3h2v15zM10 21v-5h4v5"/>',
 museum:'<path d="m2 8 10-6 10 6zM3 21h18M5 18V10m5 8V10m4 8V10m5 8V10"/>',
 chapel:'<path d="M3 21v-7l5-3V8l4-6 4 6v3l5 3v7zM10 21v-5a2 2 0 0 1 4 0v5M12 8v2"/>',
 leaf:'<path d="M4 20 17 7M5 17C1 7 12 3 21 4c0 11-6 18-16 13z"/>',
 down:'<path d="m7 10 5 5 5-5"/>', plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
 audio:'<path d="M3 10h4l5-5v14l-5-5H3zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mute:'<path d="M3 10h4l5-5v14l-5-5H3zM16 9l6 6m0-6-6 6"/>',
 keys:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 15h8"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h10"/>',
 x:'<path d="m6 6 12 12m0-12L6 18"/>', target:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
 bike:'<circle cx="5" cy="16" r="4"/><circle cx="19" cy="16" r="4"/><path d="m5 16 5-8 4 8H5m14 0-4-12h-3M7 8h5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m16.5 7.5-3 6-6 3 3-6z"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-11v1"/>'
};
export const icon = (key,size=20)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shapes[key]+'</svg>';
