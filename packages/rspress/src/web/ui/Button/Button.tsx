import styles from "./Button.module.css";

type ButtonProps = React.DetailedHTMLProps<
	React.ButtonHTMLAttributes<HTMLButtonElement>,
	HTMLButtonElement
>;

export const Button = ({ children, className, ...restProps }: ButtonProps) => {
	const classes = [className, styles.button].filter(Boolean).join(" ");

	return (
		<button className={classes} {...restProps}>
			{children}
		</button>
	);
};
