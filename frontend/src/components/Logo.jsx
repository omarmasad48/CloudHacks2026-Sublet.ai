export default function Logo({ size = 1 }) {
  return (
    <svg
      width={200 * size}
      height={100 * size}
      viewBox="0 0 200 100"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g transform="translate(36, 52)">
        <polygon points="0,-38 38,-10 38,32 -38,32 -38,-10" fill="#1D9E75"/>
        <polygon points="0,-38 38,-10 -38,-10" fill="#0F6E56"/>
        <rect x="-10" y="8" width="20" height="24" rx="10" fill="white" opacity="0.9"/>
        <circle cx="0" cy="16" r="4" fill="#1D9E75"/>
        <rect x="-2" y="16" width="4" height="8" fill="#1D9E75"/>
      </g>
    </svg>
  );
}