import { PanelsView } from "~web/constants/settings";

import { IconBrandVscode, IconCode, IconEye } from "../icons";

export const getPanelViewsValues = (showIcons?: boolean) => [
	{
		value: PanelsView.Split,
		label: showIcons ? <IconBrandVscode /> : PanelsView.Split,
	},
	{
		value: PanelsView.Preview,
		label: showIcons ? <IconEye /> : PanelsView.Preview,
	},
	{
		value: PanelsView.Editor,
		label: showIcons ? <IconCode /> : PanelsView.Editor,
	},
];
