import React, { useEffect, useRef, useState } from 'react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { ZoomIn, ZoomOut, RotateCcw, Download, Activity } from 'lucide-react';
import SimulationControls from './SimulationControls';
import StateInspector from './StateInspector';
import ExecutionTimeline from './ExecutionTimeline';
import InputSelector from './InputSelector';
import { useSimulationStore } from '../store/simulationStore';
import { EdgeCase } from '../types';

interface FlowchartPanelProps {
  chartDefinition: string;
  loading: boolean;
  isDarkMode: boolean;
  activeNodeId?: string | null;
  onNodeClick?: (nodeId: string) => void;
  downloadName?: string;
  code?: string;
  codeVariations?: any[];
  edgeCases?: EdgeCase[];
  nodeMapping?: any[];
  showSimulation?: boolean;
}

const FlowchartPanel: React.FC<FlowchartPanelProps> = ({ 
  chartDefinition, 
  loading, 
  isDarkMode,
  activeNodeId,
  onNodeClick,
  downloadName,
  code = '',
  codeVariations = [],
  edgeCases = [],
  nodeMapping = [],
  showSimulation = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState<string>('');
  const [renderError, setRenderError] = useState<boolean>(false);
  const [renderErrorMessage, setRenderErrorMessage] = useState<string | null>(null);
  const [showStateInspector, setShowStateInspector] = useState(false);

  const { trace, currentStep } = useSimulationStore();

  // Initialize and render whenever chart definition or theme changes
  useEffect(() => {
    const renderChart = async () => {
      if (!chartDefinition) return;
      
      setRenderError(false);
      
      // Dynamically import mermaid to keep it out of the main bundle
      try {
        const mermaidModule: any = await import('mermaid');
        const _mermaid = mermaidModule && mermaidModule.default ? mermaidModule.default : mermaidModule;

        // Re-initialize mermaid with correct theme
        _mermaid.initialize({
          startOnLoad: false,
          theme: isDarkMode ? 'dark' : 'default',
          securityLevel: 'loose',
          fontFamily: 'JetBrains Mono',
          flowchart: {
              useMaxWidth: false,
              htmlLabels: true,
          }
        });

        const id = `mermaid-${Date.now()}`;
        const { svg } = await _mermaid.render(id, chartDefinition);
        
        // Parse the SVG string to modify attributes
        const parser = new DOMParser();
        const doc = parser.parseFromString(svg, 'image/svg+xml');
        const svgElement = doc.documentElement;

        // CRITICAL FIX: Remove fixed dimensions to allow scaling to container
        svgElement.removeAttribute('width');
        svgElement.removeAttribute('height');
        
        // Force full size via styles
        svgElement.style.width = '500px';
        svgElement.style.height = '600px';
        svgElement.style.maxWidth = 'none';

        setSvgContent(svgElement.outerHTML);
      } catch (err: any) {
        console.error("Mermaid Render Error", err);
        setRenderError(true);
        setRenderErrorMessage(err && err.message ? String(err.message) : String(err));
      }
    };

    renderChart();
  }, [chartDefinition, isDarkMode]);

  // Handle Highlighting and Click Listeners
  useEffect(() => {
    if (!containerRef.current || !svgContent) return;

    const svgElement = containerRef.current.querySelector('svg');
    if (!svgElement) return;

    // 1. Clear previous highlights
    svgElement.querySelectorAll('.node-highlight').forEach(el => {
        el.classList.remove('node-highlight');
        (el as SVGElement).style.stroke = '';
        (el as SVGElement).style.strokeWidth = '';
        (el as SVGElement).style.filter = '';
    });

    // 2. Attach Click Listeners to Nodes
    const nodes = svgElement.querySelectorAll('.node');
    nodes.forEach((node) => {
        (node as HTMLElement).style.cursor = 'pointer';
        
        const newClone = node.cloneNode(true);
        node.parentNode?.replaceChild(newClone, node);
        
        newClone.addEventListener('click', (e) => {
            e.stopPropagation();
            const elementId = (newClone as Element).id; 
            const parts = elementId.split('-');
            if (parts.length >= 2) {
                const nodeId = parts[1]; 
                if (onNodeClick) onNodeClick(nodeId);
            }
        });
    });

    // 3. Re-select nodes and Apply Highlight
    if (activeNodeId) {
        const currentNodes = svgElement.querySelectorAll('.node');
        currentNodes.forEach(node => {
            if (node.id.includes(`-${activeNodeId}-`)) {
                 const rect = node.querySelector('rect') || node.querySelector('circle') || node.querySelector('polygon');
                 if (rect) {
                     rect.style.stroke = isDarkMode ? '#38bdf8' : '#0ea5e9'; // brand-500
                     rect.style.strokeWidth = '3px';
                     rect.style.filter = 'drop-shadow(0 0 4px rgba(14, 165, 233, 0.5))';
                     rect.classList.add('node-highlight');
                 }
            }
        });
    }

  }, [svgContent, activeNodeId, isDarkMode, onNodeClick]);

  const handleDownload = () => {
    if (!containerRef.current) return;
    const svgElement = containerRef.current.querySelector('svg');
    if (!svgElement) return;

    const clonedSvg = svgElement.cloneNode(true) as SVGElement;
    const svgData = new XMLSerializer().serializeToString(clonedSvg);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    
    // Generate contextual filename with timestamp
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-'); // YYYY-MM-DD_HH-mm-ss
    const baseFileName = downloadName ? downloadName.replace(/[^a-zA-Z0-9_-]/g, '_') : 'flowchart';
    link.download = `${baseFileName}_${timestamp}.svg`;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const buttonClass = "p-2 rounded-lg bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm border border-slate-200/50 dark:border-slate-700/50 text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-brand-600 dark:hover:text-white transition-all shadow-sm";

  if (loading) {
     return (
      <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 p-8 items-center justify-center transition-colors">
        <Activity className="animate-spin text-brand-500 mb-4" size={32} />
        <span className="text-slate-500 dark:text-slate-400 text-sm animate-pulse">Designing Flowchart...</span>
      </div>
     );
  }

  if (!chartDefinition) {
     return (
      <div className="flex flex-col items-center justify-center h-full bg-slate-50 dark:bg-slate-900 text-slate-400 dark:text-slate-500 transition-colors">
        <Activity size={48} className="mb-4 opacity-50" />
        <p className="text-center px-8">Flowchart will appear here.</p>
      </div>
    );
  }

  if (renderError) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-slate-50 dark:bg-slate-900 text-red-500 dark:text-red-400 p-8 transition-colors">
        <p className="font-semibold">Failed to render flowchart visualization.</p>
        <p className="text-xs mt-2 text-slate-500">The structure was too complex or invalid.</p>
        {renderErrorMessage && (
          <pre className="mt-3 bg-white/60 dark:bg-slate-800/60 text-xs text-left p-3 rounded max-w-full overflow-auto text-red-600 dark:text-red-300">{renderErrorMessage}</pre>
        )}
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-slate-100 dark:bg-slate-950 flex flex-col overflow-hidden relative group transition-colors">
      {/* Simulation Mode Layout - Show when trace exists */}
      {showSimulation && trace && (
        <div className="grid grid-cols-12 h-full gap-0 overflow-hidden">
          {/* Main Flowchart - 8 cols */}
          <div className="col-span-8 flex flex-col overflow-hidden border-r border-slate-200 dark:border-slate-800 relative">
            <SimulationControls disabled={loading} />
            
            <div className="flex-1 w-full overflow-hidden relative">
              <TransformWrapper
                initialScale={1}
                minScale={0.1}
                maxScale={8}
                centerOnInit={true}
                wheel={{ step: 0.1 }}
                limitToBounds={false}
                panning={{ velocityDisabled: true }}
              >
                {({ zoomIn, zoomOut, resetTransform }) => (
                  <>
                    <div className="absolute bottom-4 right-4 z-10 flex gap-2">
                      <button onClick={() => zoomIn()} className={buttonClass}><ZoomIn size={20} /></button>
                      <button onClick={() => zoomOut()} className={buttonClass}><ZoomOut size={20} /></button>
                      <button onClick={() => resetTransform()} className={buttonClass}><RotateCcw size={20} /></button>
                    </div>

                    <TransformComponent 
                      wrapperClass="w-full h-full !bg-transparent" 
                      contentClass="w-full h-full min-h-full min-w-full flex items-center justify-center pointer-events-auto"
                    >
                      <div 
                        ref={containerRef}
                        className="w-full h-full flex items-center justify-center"
                        dangerouslySetInnerHTML={{ __html: svgContent }}
                      />
                    </TransformComponent>
                  </>
                )}
              </TransformWrapper>
            </div>

            <InputSelector 
              code={code}
              codeVariations={codeVariations}
              edgeCases={edgeCases}
              nodeMapping={nodeMapping}
              isDarkMode={isDarkMode}
            />
          </div>

          {/* State Inspector - 4 cols - NEW Phase 1.2 Panel */}
          <div className={`col-span-4 overflow-hidden border-l ${isDarkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-50'}`}>
            <StateInspector isDarkMode={isDarkMode} />
          </div>
        </div>
      )}

      {/* Before Simulation - Show InputSelector and flowchart side by side */}
      {showSimulation && !trace && (
        <div className="grid grid-cols-12 h-full gap-0 overflow-hidden">
          {/* Flowchart - 8 cols */}
          <div className="col-span-8 flex flex-col overflow-hidden border-r border-slate-200 dark:border-slate-800 relative">
            <div className="flex-1 w-full overflow-hidden relative">
              <TransformWrapper
                initialScale={1}
                minScale={0.1}
                maxScale={8}
                centerOnInit={true}
                wheel={{ step: 0.1 }}
                limitToBounds={false}
                panning={{ velocityDisabled: true }}
              >
                {({ zoomIn, zoomOut, resetTransform }) => (
                  <>
                    <div className="absolute bottom-4 right-4 z-10 flex gap-2">
                      <button onClick={() => zoomIn()} className={buttonClass}><ZoomIn size={20} /></button>
                      <button onClick={() => zoomOut()} className={buttonClass}><ZoomOut size={20} /></button>
                      <button onClick={() => resetTransform()} className={buttonClass}><RotateCcw size={20} /></button>
                    </div>

                    <TransformComponent 
                      wrapperClass="w-full h-full !bg-transparent" 
                      contentClass="w-full h-full min-h-full min-w-full flex items-center justify-center pointer-events-auto"
                    >
                      <div 
                        ref={containerRef}
                        className="w-full h-full flex items-center justify-center"
                        dangerouslySetInnerHTML={{ __html: svgContent }}
                      />
                    </TransformComponent>
                  </>
                )}
              </TransformWrapper>
            </div>
          </div>

          {/* InputSelector - 4 cols - READY TO TEST */}
          <div className={`col-span-4 overflow-hidden border-l ${isDarkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-50'}`}>
            <InputSelector 
              code={code}
              codeVariations={codeVariations}
              edgeCases={edgeCases}
              nodeMapping={nodeMapping}
              isDarkMode={isDarkMode}
            />
          </div>
        </div>
      )}

      {/* Standard Flowchart Mode (No Simulation) */}
      {!showSimulation && (
        <>
          <div className="absolute top-4 right-4 z-10 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
              onClick={handleDownload}
              className={buttonClass}
              title="Download SVG"
            >
              <Download size={20} />
            </button>
          </div>

          <div className="flex-1 w-full h-full overflow-hidden relative">
            <TransformWrapper
              initialScale={1}
              minScale={0.1}
              maxScale={8}
              centerOnInit={true}
              wheel={{ step: 0.1 }}
              limitToBounds={false}
              panning={{ velocityDisabled: true }}
            >
              {({ zoomIn, zoomOut, resetTransform }) => (
                <>
                  <div className="absolute bottom-4 right-4 z-10 flex gap-2">
                    <button onClick={() => zoomIn()} className={buttonClass}><ZoomIn size={20} /></button>
                    <button onClick={() => zoomOut()} className={buttonClass}><ZoomOut size={20} /></button>
                    <button onClick={() => resetTransform()} className={buttonClass}><RotateCcw size={20} /></button>
                  </div>

                  <TransformComponent 
                    wrapperClass="w-full h-full !bg-transparent" 
                    contentClass="w-full h-full min-h-full min-w-full flex items-center justify-center pointer-events-auto"
                  >
                    <div 
                      ref={containerRef}
                      className="w-full h-full flex items-center justify-center"
                      dangerouslySetInnerHTML={{ __html: svgContent }}
                    />
                  </TransformComponent>
                </>
              )}
            </TransformWrapper>
          </div>
        </>
      )}
    </div>
  );
};

export default FlowchartPanel;