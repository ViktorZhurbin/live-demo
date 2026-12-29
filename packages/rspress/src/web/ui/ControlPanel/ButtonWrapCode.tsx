import { useLocalStorageWrapCode } from "~web/hooks/useLocalStorage";

import { Button } from "../Button/Button";
import { IconTextWrap, IconTextWrapDisabled } from "../icons";

export const ButtonWrapCode = () => {
	const [wrapped, setWrapped] = useLocalStorageWrapCode();

	const toggleWrapped = () => {
		setWrapped(!wrapped);
	};

	const Icon = wrapped ? IconTextWrap : IconTextWrapDisabled;

	return (
		<Button title="Toggle code wrap" onClick={toggleWrapped}>
			<Icon />
		</Button>
	);
};
