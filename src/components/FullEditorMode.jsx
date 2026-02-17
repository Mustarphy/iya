import { useEffect, useRef } from 'react'
import * as fabric from 'fabric'
import './FullEditorMode.css'

const drawCrescent = (canvas, x, y) => {
  const crescent = new fabric.Path('M 0 20 Q 15 10, 0 0 Q 10 10, 0 20 Z', {
    left: x, top: y, fill: '#FFD700', scaleX: 2, scaleY: 2, selectable: false
  })
  canvas.add(crescent)
}

const drawStar = (canvas, x, y) => {
  const star = new fabric.Polygon([
    { x: 0, y: -10 }, { x: 2, y: -3 }, { x: 9, y: -3 }, { x: 3, y: 2 },
    { x: 5, y: 9 }, { x: 0, y: 4 }, { x: -5, y: 9 }, { x: -3, y: 2 },
    { x: -9, y: -3 }, { x: -2, y: -3 }
  ], { left: x, top: y, fill: '#FFD700', scaleX: 1.5, scaleY: 1.5, selectable: false })
  canvas.add(star)
}

const drawMosque = (canvas, x, y) => {
  canvas.add(new fabric.Circle({
    left: x, top: y, radius: 30, fill: '#FFD700',
    originX: 'center', originY: 'center', selectable: false
  }))
  canvas.add(new fabric.Rect({
    left: x - 25, top: y + 20, width: 50, height: 40,
    fill: '#FFD700', selectable: false
  }))
}

const drawLantern = (canvas, x, y) => {
  canvas.add(new fabric.Rect({
    left: x - 10, top: y, width: 20, height: 5, fill: '#FFD700', selectable: false
  }))
  canvas.add(new fabric.Rect({
    left: x - 15, top: y + 5, width: 30, height: 40,
    fill: '#FFA500', selectable: false, rx: 5, ry: 5
  }))
  canvas.add(new fabric.Triangle({
    left: x - 10, top: y + 45, width: 20, height: 15,
    fill: '#FFD700', selectable: false
  }))
}

const FullEditorMode = ({ template, initialFormData, onBack }) => {
  const canvasRef = useRef(null)
  const fabricCanvasRef = useRef(null)

  useEffect(() => {
    if (canvasRef.current && !fabricCanvasRef.current) {
      fabricCanvasRef.current = new fabric.Canvas(canvasRef.current, {
        width: 800,
        height: 600,
        backgroundColor: '#1a472a'
      })
    }
    return () => {
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.dispose()
        fabricCanvasRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (fabricCanvasRef.current && template) {
      loadTemplate()
    }
  }, [template, initialFormData])

  const loadTemplate = () => {
    const canvas = fabricCanvasRef.current
    canvas.clear()
    canvas.backgroundColor = template.background
    template.decorations.forEach(dec => {
      if (dec.type === 'crescent') drawCrescent(canvas, dec.x, dec.y)
      if (dec.type === 'star') drawStar(canvas, dec.x, dec.y)
      if (dec.type === 'mosque') drawMosque(canvas, dec.x, dec.y)
      if (dec.type === 'lantern') drawLantern(canvas, dec.x, dec.y)
    })
    const layout = template.layout
    Object.keys(initialFormData).forEach(key => {
      if (layout[key]) {
        const config = layout[key]
        const text = new fabric.Textbox(initialFormData[key], {
          left: config.x, top: config.y,
          fontSize: config.fontSize, fontFamily: config.fontFamily,
          fill: config.color, width: config.width,
          textAlign: config.textAlign, originX: 'center', originY: 'top'
        })
        canvas.add(text)
      }
    })
    canvas.renderAll()
  }

  const handleDownload = () => {
    const link = document.createElement('a')
    link.download = 'ramadan-flyer.png'
    link.href = fabricCanvasRef.current.toDataURL({ format: 'png', quality: 1, multiplier: 2 })
    link.click()
  }

  const addText = () => {
    const text = new fabric.Textbox('Your Text Here', {
      left: 200, top: 200, fontSize: 24, fill: '#FFFFFF', width: 300
    })
    fabricCanvasRef.current.add(text)
    fabricCanvasRef.current.setActiveObject(text)
    fabricCanvasRef.current.renderAll()
  }

  const addLogo = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = (e) => {
      const file = e.target.files[0]
      const reader = new FileReader()
      reader.onload = (event) => {
        fabric.FabricImage.fromURL(event.target.result).then((img) => {
          img.scaleToWidth(150)
          img.set({ left: 100, top: 100 })
          fabricCanvasRef.current.add(img)
          fabricCanvasRef.current.renderAll()
        })
      }
      reader.readAsDataURL(file)
    }
    input.click()
  }

  const deleteSelected = () => {
    const activeObject = fabricCanvasRef.current.getActiveObject()
    if (activeObject) {
      fabricCanvasRef.current.remove(activeObject)
      fabricCanvasRef.current.renderAll()
    }
  }

  return (
    <div className="full-editor-mode">
      <div className="editor-header">
        <button className="btn-back" onClick={onBack}>← Back</button>
        <h2>🔵 Full Editor Mode</h2>
        <button className="btn-download-editor" onClick={handleDownload}>📥 Download</button>
      </div>

      <div className="editor-grid">
        <div className="tools-panel">
          <h3>Tools</h3>
          <button className="tool-btn btn-add-text" onClick={addText}>➕ Add Text</button>
          <button className="tool-btn btn-add-logo" onClick={addLogo}>🖼️ Add Logo</button>
          <button className="tool-btn btn-delete" onClick={deleteSelected}>🗑️ Delete Selected</button>
          <div className="tips">
            <p><strong>Tips:</strong></p>
            <ul>
              <li>Click to select</li>
              <li>Drag to move</li>
              <li>Corners to resize</li>
              <li>Double-click to edit text</li>
            </ul>
          </div>
        </div>
        <div className="canvas-panel">
          <canvas ref={canvasRef} />
        </div>
      </div>
    </div>
  )
}

export default FullEditorMode