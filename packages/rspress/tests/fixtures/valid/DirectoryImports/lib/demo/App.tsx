import { LIB as parent } from "..";
import { LIB as parentSlash } from "../";
import { DEMO as current } from ".";
import { DEMO as currentSlash } from "./";

export const App = () => (
	<div>{[parent, parentSlash, current, currentSlash].join(" ")}</div>
);
