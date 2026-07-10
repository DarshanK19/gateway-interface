import './StepWrapper.scss';

export default function StepWrapper({ title, description, children }) {
  return (
    <div className="step-wrapper">
      <div className="step-wrapper__header">
        <h2 className="step-wrapper__title">{title}</h2>
        {description && <p className="step-wrapper__description">{description}</p>}
      </div>
      <div className="step-wrapper__content">{children}</div>
    </div>
  );
}
