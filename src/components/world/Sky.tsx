// Layered cloud banks sit behind the transparent 3D viewport.
export function Sky() {
	return (
		<svg
			className="horizon"
			viewBox="0 0 1440 960"
			preserveAspectRatio="xMidYMid slice"
			aria-hidden="true"
		>
			<defs>
				<linearGradient id="day" x2="0" y2="1">
					<stop stopColor="#70baf4" />
					<stop offset=".42" stopColor="#abe2f5" />
					<stop offset=".73" stopColor="#ffe7c9" />
					<stop offset="1" stopColor="#f5bad0" />
				</linearGradient>
				<linearGradient id="lit" x2=".2" y2="1">
					<stop stopColor="#fffcf0" />
					<stop offset=".38" stopColor="#fff3ec" />
					<stop offset="1" stopColor="#d8dafc" />
				</linearGradient>
				<linearGradient id="shadow" x2=".34" y2="1">
					<stop stopColor="#fce9ed" />
					<stop offset="1" stopColor="#a9c1ef" />
				</linearGradient>
				<radialGradient id="sun-glow">
					<stop stopColor="#fff8ca" stopOpacity=".98" />
					<stop offset=".35" stopColor="#fff2b7" stopOpacity=".43" />
					<stop offset="1" stopColor="#fffbd6" stopOpacity="0" />
				</radialGradient>
				<g id="puff">
					<path d="M0 96 Q6 77 38 79 Q43 56 67 58 Q81 22 131 44 C160 -25 263 -12 275 55 Q321 37 343 81 Q380 73 400 100 L0 100Z" />
					<ellipse cx="200" cy="98" rx="219" ry="6" />
				</g>
				<g id="bank">
					<path
						fill="url(#lit)"
						d="M-80 245 Q-12 125 114 147 Q142 75 223 93 C244 -27 456 -31 493 89 Q572 66 603 142 Q728 102 754 219 Q890 210 920 361 L-80 432Z"
					/>
					<path
						fill="url(#shadow)"
						d="M-71 304 Q-15 178 130 187 Q168 93 240 136 Q250 65 334 53 Q300 89 348 138 Q470 75 524 190 Q612 166 655 235 Q758 198 831 290 L930 412 L-71 460Z"
					/>
				</g>
				<path id="wing" d="M0 0Q10 -2 16 7Q23 -5 37 -4Q24 -1 16 12Q8 3 0 0Z" />
			</defs>
			<path fill="url(#day)" d="M0 0H1440V960H0Z" />
			<circle fill="url(#sun-glow)" cx="334" cy="321" r="452" />
			<circle fill="#fffae3" opacity=".91" cx="334" cy="321" r="51" />
			<g fill="#fff" opacity=".57" className="wisps">
				<use href="#puff" transform="translate(-96 270) scale(1.24 .58)" />
				<use href="#puff" transform="translate(688 174) scale(.84 .36)" />
				<use href="#puff" transform="translate(820 366) scale(1.55 .91)" />
				<use href="#puff" transform="translate(288 570) scale(.64 .3)" />
			</g>
			<g fill="#4f7391" opacity=".74">
				<use href="#wing" transform="translate(210 252) scale(.73) rotate(4)" />
				<use href="#wing" transform="translate(261 221) scale(.4) rotate(19)" />
				<use href="#wing" transform="translate(174 236) scale(.46) rotate(-14)" />
				<use href="#wing" transform="translate(806 332) scale(.54) rotate(-13)" />
				<use href="#wing" transform="translate(854 326) scale(.29) rotate(12)" />
			</g>
			<use href="#bank" transform="translate(-378 497) scale(1.03 1.24)" opacity=".68" />
			<use href="#bank" transform="translate(538 563) scale(1.38 1.22)" opacity=".65" />
			<use href="#bank" transform="translate(915 777) scale(-1.42 .81)" />
			<use href="#bank" transform="translate(632 744) scale(1.23 .87)" />
		</svg>
	);
}
