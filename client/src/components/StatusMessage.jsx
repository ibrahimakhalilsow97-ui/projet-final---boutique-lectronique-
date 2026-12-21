export default function StatusMessage({ type = "info", title, message, children }) {
  if (!message && !title && !children) return null;

  return (
    <div className={`status-message ${type}`} role={type === "error" ? "alert" : "status"}>
      {title ? <p className="status-title">{title}</p> : null}
      {message ? <p className="status-text">{message}</p> : null}
      {children}
    </div>
  );
}
