import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { ZoomIn, ZoomOut, RotateCcw, Download, Activity } from 'lucide-react';

interface FlowchartPanelProps {
  chartDefinition: string;
  loading: boolean;
  isDarkMode: boolean;
  activeNodeId?: string | null;
  onNodeClick?: (nodeId: string) => void;
}

const FlowchartPanel: React.FC<FlowchartPanelProps> = ({ 
  chartDefinition, 
  loading, 
  isDarkMode,
  activeNodeId,
  onNodeClick
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState<string>('');
  const [renderError, setRenderError] = useState<boolean>(false);

  // Initialize and render whenever chart definition or theme changes
  useEffect(() => {
    const renderChart = async () => {
      if (!chartDefinition) return;
      
      setRenderError(false);
      
      // Re-initialize mermaid with correct theme
      mermaid.initialize({
        startOnLoad: false,
        theme: isDarkMode ? 'dark' : 'default',
        securityLevel: 'loose',
        fontFamily: 'JetBrains Mono',
      });

      try {
        const id = `mermaid-${Date.now()}`;
        const { svg } = await mermaid.render(id, chartDefinition);
        setSvgContent(svg);
      } catch (err) {
        console.error("Mermaid Render Error", err);
        setRenderError(true);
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
        // Use logic to extract ID. Usually mermaid ids are 'flowchart-{id}-{actual_id}'
        // We set cursor pointer to indicate interactivity
        (node as HTMLElement).style.cursor = 'pointer';
        
        // Remove old listeners to prevent dupes (naive approach, but functional for react re-renders)
        const newClone = node.cloneNode(true);
        node.parentNode?.replaceChild(newClone, node);
        
        newClone.addEventListener('click', (e) => {
            e.stopPropagation();
            // Try to parse the ID from the element ID or internal text if needed
            // The ID usually ends with the node ID from the graph definition
            const elementId = (newClone as Element).id; 
            // format is usually: flowchart-{nodeId}-{random}
            // But relying on fuzzy match is better:
            // We need to return an ID that the parent can map back to code.
            
            // Heuristic: Extract the part between 'flowchart-' and the next '-'? 
            // Or often the mapping ID is encoded in the 'id' attribute of the group.
            // Example id: "flowchart-N1-23" where N1 is the node ID.
            const parts = elementId.split('-');
            if (parts.length >= 2) {
                // The second part is usually the node ID (e.g. N1)
                const nodeId = parts[1]; 
                if (onNodeClick) onNodeClick(nodeId);
            }
        });
    });

    // 3. Re-select nodes after clone (since references changed) and Apply Highlight if activeNodeId exists
    if (activeNodeId) {
        const currentNodes = svgElement.querySelectorAll('.node');
        currentNodes.forEach(node => {
            if (node.id.includes(`-${activeNodeId}-`)) {
                 // Add visual highlight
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

    // Clone to ensure we don't break the view
    const clonedSvg = svgElement.cloneNode(true) as SVGElement;
    
    // Serialize
    const svgData = new XMLSerializer().serializeToString(clonedSvg);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'codeflow-diagram.svg';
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
        <p>Failed to render flowchart visualization.</p>
        <p className="text-xs mt-2 text-slate-500">The structure was too complex or invalid.</p>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-slate-100 dark:bg-slate-950 flex flex-col overflow-hidden relative group transition-colors">
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
         <button 
            onClick={handleDownload}
            className={buttonClass}
            title="Download SVG"
          >
            <Download size={20} />
          </button>
      </div>

      <div className="flex-1 w-full h-full overflow-hidden">
        <TransformWrapper
          initialScale={1}
          minScale={0.5}
          maxScale={4}
          centerOnInit
          wheel={{ step: 0.1 }}
          limitToBounds={false}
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
                  className="w-full h-full flex items-center justify-center p-8"
                  dangerouslySetInnerHTML={{ __html: svgContent }}
                />
              </TransformComponent>
            </>
          )}
        </TransformWrapper>
      </div>
    </div>
  );
};

export default FlowchartPanel;