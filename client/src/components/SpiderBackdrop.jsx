// Side red webs + comic-style hanging Spider-Man backdrop inspired by ui refernces/download.jpg

export function SpiderBackdrop() {
  return (
    <div className="spider-backdrop" aria-hidden="true">
      {/* Top-left red corner web */}
      <svg className="red-web red-web-tl" viewBox="0 0 260 260" fill="none">
        <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
          <path d="M0 0L245 35M0 0L215 105M0 0L165 170M0 0L100 220M0 0L32 250" strokeWidth="2.6" />
          <path
            d="M65 9C62 24 54 38 42 48C30 57 17 64 8 68"
            strokeWidth="2.2"
          />
          <path
            d="M128 18C121 44 106 67 84 85C62 102 38 114 16 122"
            strokeWidth="2.2"
          />
          <path
            d="M192 27C181 66 157 98 124 123C92 148 56 164 24 176"
            strokeWidth="2.4"
          />
          <path
            d="M245 35C228 84 198 128 156 161C114 193 68 214 32 232"
            strokeWidth="2.8"
          />
        </g>
      </svg>

      {/* Bottom-left subtle red web */}
      <svg className="red-web red-web-bl" viewBox="0 0 200 200" fill="none">
        <g stroke="currentColor" strokeLinecap="round">
          <path d="M0 200L25 20M0 200L82 48M0 200L140 96M0 200L182 158" strokeWidth="2.2" />
          <path d="M12 115C38 118 60 132 76 152C88 167 95 182 98 194" strokeWidth="2" />
          <path d="M20 55C62 62 98 85 124 118C144 143 158 170 165 190" strokeWidth="2.2" />
        </g>
      </svg>

      {/* Right-side red web + hanging cartoon Spider-Man */}
      <div className="hanging-spidey-wrap">
        <svg className="hanging-spidey-svg" viewBox="0 0 180 340" fill="none">
          {/* Top-right anchor web */}
          <path
            d="M180 0L45 26M180 0L78 72M180 0L125 112"
            stroke="#D42027"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M95 17C102 34 115 48 132 56C146 63 162 67 174 68"
            stroke="#D42027"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.72"
          />

          {/* Swaying web thread + upside-down cartoon Spider-Man */}
          <g className="hanging-spidey-body">
            {/* Web thread */}
            <line x1="92" y1="0" x2="92" y2="128" stroke="#141414" strokeWidth="1.8" className="spidey-thread" />

            {/* Bent knees / legs tucked up on web */}
            <path
              d="M92 126L74 142L84 166"
              stroke="#141414"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M92 126L74 142L84 166"
              stroke="#D42027"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M94 128L114 146L104 170"
              stroke="#141414"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M94 128L114 146L104 170"
              stroke="#D42027"
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Torso (black/navy suit + red chest panel) */}
            <path
              d="M78 166C76 184 79 202 88 214H100C109 202 112 184 110 166Z"
              fill="#1E2433"
              stroke="#141414"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M84 172L94 164L104 172L99 206H89Z"
              fill="#D42027"
              stroke="#141414"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {/* Arms — one holding web/hip, one relaxed comic pose */}
            <path
              d="M80 202L62 184L68 162"
              stroke="#141414"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M80 202L62 184L68 162"
              stroke="#D42027"
              strokeWidth="5.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M108 202L126 222L116 240"
              stroke="#141414"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M108 202L126 222L116 240"
              stroke="#D42027"
              strokeWidth="5.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Upside-down Mask Head */}
            <ellipse
              cx="94"
              cy="232"
              rx="17"
              ry="20"
              fill="#D42027"
              stroke="#141414"
              strokeWidth="3"
            />
            {/* Mask web lines */}
            <path
              d="M94 212V252M78 232H110M82 220L106 244M106 220L82 244"
              stroke="#141414"
              strokeWidth="1.2"
              opacity="0.55"
            />
            {/* Iconic White Comic Eyes (upside down) */}
            <path
              d="M81 236C82 229 88 227 92 232C89 237 84 239 81 236Z"
              fill="#FAF8F4"
              stroke="#141414"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M107 236C106 229 100 227 96 232C99 237 104 239 107 236Z"
              fill="#FAF8F4"
              stroke="#141414"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}
