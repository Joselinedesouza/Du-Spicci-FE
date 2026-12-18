const paths = {
  menu: 'M4 6h16M4 12h16M4 18h16',
  people:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  tag: 'M3 3h8l10 10-8 8L3 11V3Zm4 4h.01',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  eyeOff:
    'm3 3 18 18M10.5 5.1 12 5c6.5 0 10 7 10 7a19 19 0 0 1-3.1 4.2M6 6.3A21 21 0 0 0 2 12s3.5 7 10 7c1.7 0 3.2-.5 4.5-1.2M9.9 9.9a3 3 0 0 0 4.2 4.2',
  home: 'M3 10 12 3l9 7v10H14v-7h-4v7H3Z',
  wallet: 'M3 6h18v15H3V6Zm0 0 13-3v3m0 6h5v5h-5z',
  chart: 'M4 20V11m8 9V4m8 16v-6',
  pig: 'M5 9C5 5 15 3 19 9h3v6l-3 1-1 5h-3v-3H9l-1 3H5l-1-6C0 13 1 10 3 11m13-5 2-4v5m-9 2h5',
  plus: 'M12 4v16M4 12h16',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  edit: 'm15 4 5 5M4 20l4-1L21 6l-4-4L4 15Z',
  shield: 'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6Z',
  logout: 'M9 4H4v16h5m5-12 4 4-4 4m-5-4h13',
  refresh: 'M20 7v5h-5M4 17v-5h5M5 8a8 8 0 0 1 13-3l2 3M4 16l2 3a8 8 0 0 0 13-3',
  close: 'm6 6 12 12M6 18 18 6',
  spark: 'm12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
}

export type IconName = keyof typeof paths

export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
