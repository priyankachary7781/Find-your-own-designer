import "./common.css";

export default function FilterBar({ value, onChange, placeholder, ...props }) {
  return (
    <div className="common-filter-bar">
      <input
        className="common-filter-input"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        {...props}
      />
    </div>
  );
}
