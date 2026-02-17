import React from 'react';
import './TemplateSelector.css';

const TemplateSelector = ({ templates, onSelectTemplate }) => {
  return (
    <div className="template-selector">
        <div className="container">
            <div className="header">
                <h1>🌙 Ramadan Flyer Generator </h1>
                <p>Create beautiful Ramadan greetings for your business</p>
            </div>

            <div className="templates-grid">
                {templates.map(template => (
                    <div key={template.id} className="template-card">
                        <div className="template-preview" style={{background: template.background}}>

                            <div className="preview-content">
                                <div className="preview-heading">Ramadan Mubarak</div>
                                <div className="preview-brand">YOur Business Name</div>
                            </div>
                        </div>

                        <div className="template-info">
                            <h3>{template.name}</h3>
                            <div className="button-group">
                                <button className="btn btn-quick" onClick={() => onSelectTemplate(template, 'quick')}>
                                    Quick Edit
                                </button>
                                <button className="btn btn-editor" onClick={() => onSelectTemplate(template, 'editor')}>
                                    Full Editor
                                </button>
                            </div>
                        </div>
                        </div>
                ))}
            </div>
        </div>

    </div>
  )
}

export default TemplateSelector