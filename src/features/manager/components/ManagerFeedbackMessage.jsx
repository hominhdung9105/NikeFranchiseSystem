const ManagerFeedbackMessage = ({ as = "div", tone = "default", className = "", children }) => {
  const Component = as;
  const classes = [
    "manager-feedback",
    tone === "error" ? "manager-feedback--error" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return <Component className={classes}>{children}</Component>;
};

export default ManagerFeedbackMessage;
