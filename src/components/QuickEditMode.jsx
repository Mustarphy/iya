import React, { useEffect, useRef } from 'react';
import './QuickEditMode.css';

const QuickEditMode = ({ template, formData, setFormData, onBack }) => {
    const canvasRef = useRef(null);
    
    useEffect(() => {
        if (canvasRef.current && template) {
            generatePreview();
        }
    }, [template, formData]);

    const generatePreview = () => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        canvas.width = 800;
        canvas.height = 600;

        // Braw background gradient
        const gradient = ctx.createLinearGradient(0, 0, 800, 600);

        if (template.id ===1) {
            gradient.addColorStop(0, '#1a472a');
            gradient.addColorStop(0.5, '#2d5a3d');
            gradient.addColorStop(1, '#1a472a');
        } else if (template.id === 2) {
            gradient.addColorStop(0, '#4a1c40');
            gradient.addColorStop(0.5, '#7b2d6e');
            gradient.addColorStop(1, '#4a1c40');
        } else if (template.id === 3) {
            gradient.addColorStop(0, '#0a4d4d');
            gradient.addColorStop(0.5, '#1a7a7a');
            gradient.addColorStop(1, '#0a4d4d');
        }

        ctx.fillStyle = gradient;
        ctx.fillReact(0, 0, 800, 600);

        // Draw decorative elements (simplified)
        template.decorations.forEach(dec => {
            ctx.fillStyle = '#FFD700';
            if (dec.type === 'crescent' || dec.type === 'star') {
                ctx.beginPath();
                ctx.arc(dec.x, dec.y, 20, 0, Math.PI * 2);
                ctx.fill();
            } else if (dec.type === 'mosque' || dec.type === 'lantern') {
                ctx.fillRect(dec.x - 20, dec.y, 40, 50 );
            }
        });

        // Draw text
        const layout = template.layout;

        Object.keys(formData).forEach(key => {
            if (layout[key] && formData[key]) {
                const config = layout[key];
                ctx.font = `${config.fontSize}px ${config.fontFamily}`;
        ctx.fillStyle = config.color;
        ctx.textAlign = config.textAlign;
        ctx.fillText(formData[key], config.x, config.y);
            }
        });
    };

    const handleDownload = () => {
        const link = document.createElement('a');
        link.download = 'ramadan-flyer.png';
        link.href = canvasRef.current.toDataURL();
        link.click();
    };

    const handleInputChange = (key, value) => {
        setFormData({ ...formData, [key]: value });
    };

  return (
    <div className="quick-edit-mode">
      <div className="container">
        <button className="btn-back" onClick={onBack}>
          ← Back to Templates
        </button>

        <div className="quick-edit-grid">
          {/* Form Panel */}
          <div className="form-panel">
            <h2>🟢 Quick Edit Mode</h2>
            <p className="subtitle">Fill in your details and generate instantly</p>

            {Object.keys(formData).map(key => (
              <div key={key} className="form-group">
                <label>
                  {key.replace(/([A-Z])/g, ' $1').trim()}
                </label>
                {key === 'message' ? (
                  <textarea
                    value={formData[key]}
                    onChange={(e) => handleInputChange(key, e.target.value)}
                    rows={4}
                  />
                ) : (
                  <input
                    type="text"
                    value={formData[key]}
                    onChange={(e) => handleInputChange(key, e.target.value)}
                  />
                )}
              </div>
            ))}

            <button className="btn-download" onClick={handleDownload}>
              📥 Download Flyer
            </button>
          </div>

          {/* Preview Panel */}
          <div className="preview-panel">
            <h3>Preview</h3>
            <canvas
              ref={canvasRef}
              className="preview-canvas"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickEditMode