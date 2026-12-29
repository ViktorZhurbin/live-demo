/**
 * The toolbar's icons, copied from Tabler Icons so that readers' sites don't
 * install the whole set. `Button.module.css` sets their size.
 *
 * @license Tabler Icons (https://tabler.io/icons), MIT, Copyright (c) 2020-2026 Paweł Kuna
 */
type IconProps = {
	/** Path data, one entry per `<path>`. */
	paths: string[];
	strokeWidth?: number;
};

const Icon = ({ paths, strokeWidth = 2 }: IconProps) => (
	<svg
		xmlns="http://www.w3.org/2000/svg"
		width={24}
		height={24}
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		strokeWidth={strokeWidth}
		strokeLinecap="round"
		strokeLinejoin="round"
	>
		{paths.map((d) => (
			<path key={d} d={d} />
		))}
	</svg>
);

export const IconBrandVscode = () => (
	<Icon
		strokeWidth={1.5}
		paths={[
			"M16 3v18l4 -2.5v-13l-4 -2.5",
			"M9.165 13.903l-4.165 3.597l-2 -1l4.333 -4.5m1.735 -1.802l6.932 -7.198v5l-4.795 4.141",
			"M16 16.5l-11 -10l-2 1l13 13.5",
		]}
	/>
);

export const IconCode = () => (
	<Icon paths={["M7 8l-4 4l4 4", "M17 8l4 4l-4 4", "M14 4l-4 16"]} />
);

export const IconEye = () => (
	<Icon
		paths={[
			"M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0",
			"M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6",
		]}
	/>
);

export const IconMaximize = () => (
	<Icon
		paths={[
			"M4 8v-2a2 2 0 0 1 2 -2h2",
			"M4 16v2a2 2 0 0 0 2 2h2",
			"M16 4h2a2 2 0 0 1 2 2v2",
			"M16 20h2a2 2 0 0 0 2 -2v-2",
		]}
	/>
);

export const IconMinimize = () => (
	<Icon
		paths={[
			"M15 19v-2a2 2 0 0 1 2 -2h2",
			"M15 5v2a2 2 0 0 0 2 2h2",
			"M5 15h2a2 2 0 0 1 2 2v2",
			"M5 9h2a2 2 0 0 0 2 -2v-2",
		]}
	/>
);

export const IconTextWrap = () => (
	<Icon
		paths={[
			"M4 6l16 0",
			"M4 18l5 0",
			"M4 12h13a3 3 0 0 1 0 6h-4l2 -2m0 4l-2 -2",
		]}
	/>
);

export const IconTextWrapDisabled = () => (
	<Icon paths={["M4 6l10 0", "M4 18l10 0", "M4 12h17l-3 -3m0 6l3 -3"]} />
);
