/** An ellipse with a smaller one cut out of it a little higher: thin on top, thick at the bottom. */
export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 22 20" width="22" height="20" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M11 1c5.500 0 10 3.900 10 8.900S16.500 19 11 19 1 14.900 1 9.900 5.500 1 11 1Zm0 1.400c-4.800 0-8.600 3-8.600 6.700S6.200 15.300 11 15.300s8.600-2.500 8.600-6.200S15.800 2.400 11 2.400Z"
      />
    </svg>
  );
}
