import { useEffect, useRef, useState } from 'react';
import Plotly from 'plotly.js-dist-min';

const ShabadGraph3D = ({ shabadDataPoints, primeShabadId, setPrimeShabadId, selectedView, onViewChange }) => {
  const plotContainerRefs = useRef([]);

  useEffect(() => {
    if (!shabadDataPoints || shabadDataPoints.length === 0) {
      return;
    }

    const xValues = shabadDataPoints.map((point) => point.coords.x);
    const yValues = shabadDataPoints.map((point) => point.coords.y);
    const zValues = shabadDataPoints.map((point) => point.coords.z);
    const idValues = shabadDataPoints.map((point) => point.id);
    const textLabels = shabadDataPoints.map((point) =>
      `<b>Shabad #${point.id}</b><br>${point.firstGurmukhi || ''}<br><i>${point.firstLine || 'No text available'}</i>`
    );

    const baseMarker = {
      size: 6,
      color: zValues,
      colorscale: 'Viridis',
      opacity: 0.8,
      line: {
        color: 'rgba(255, 255, 255, 0.25)',
        width: 0.5,
      },
    };

    const primePoint = shabadDataPoints.find((point) => point.id === primeShabadId);

    const translatedPoints = (primePoint
      ? shabadDataPoints
          .filter((point) => point.id !== primePoint.id)
          .map((point) => ({
            ...point,
            translatedCoords: {
              x: point.coords.x - primePoint.coords.x,
              y: point.coords.y - primePoint.coords.y,
              z: point.coords.z - primePoint.coords.z,
            },
          }))
      : []
    );

    const translatedXValues = translatedPoints.map((point) => point.translatedCoords?.x ?? point.coords.x);
    const translatedYValues = translatedPoints.map((point) => point.translatedCoords?.y ?? point.coords.y);
    const translatedZValues = translatedPoints.map((point) => point.translatedCoords?.z ?? point.coords.z);

    const lineX = [];
    const lineY = [];
    const lineZ = [];
    translatedPoints.forEach((point) => {
      lineX.push(0, point.translatedCoords.x, null);
      lineY.push(0, point.translatedCoords.y, null);
      lineZ.push(0, point.translatedCoords.z, null);
    });

    const makeLineTrace = (x, y, z, type) => ({
      x,
      y,
      z,
      mode: 'lines',
      type,
      hoverinfo: 'none',
      line: {
        color: 'rgba(255, 165, 0, 0.4)',
        width: 1.5,
      },
    });

    const makeNodeTrace = (x, y, z, type) => ({
      x,
      y,
      z,
      mode: 'markers',
      type,
      text: translatedPoints.map((point) => `<b>Shabad #${point.id}</b><br>${point.firstGurmukhi || ''}<br><i>${point.firstLine || 'No text available'}</i>`),
      hoverinfo: 'text',
      customdata: translatedPoints.map((point) => point.id),
      marker: {
        ...baseMarker,
        color: z,
      },
    });

    const makePrimeTrace = (x, y, z, type) => {
      if (!primePoint) {
        return null;
      }

      return {
        x: [0],
        y: [0],
        z: type === 'scatter3d' ? [0] : undefined,
        mode: 'markers',
        type,
        text: [`Prime Shabad: ${primePoint.id}`],
        hoverinfo: 'text',
        customdata: [primePoint.id],
        marker: {
          color: '#ff9900',
          size: 12,
          symbol: 'circle',
          opacity: 0.95,
          line: {
            color: 'rgba(255, 255, 255, 0.6)',
            width: 1.2,
          },
        },
      };
    };

    const chartConfigs = [
      {
        title: 'Semantic Space (3D)',
        traces: [
          makeLineTrace(lineX, lineY, lineZ, 'scatter3d'),
          makeNodeTrace(translatedXValues, translatedYValues, translatedZValues, 'scatter3d'),
          makePrimeTrace(translatedXValues, translatedYValues, translatedZValues, 'scatter3d'),
        ].filter(Boolean),
        layout: {
          title: { text: 'Shabad Semantic Space (3D)', font: { size: 18, color: '#e0e0e0', family: 'Arial, sans-serif' } },
          paper_bgcolor: '#121318',
          plot_bgcolor: '#121318',
          scene: {
            xaxis: { title: 'Meaning (X)', titlefont: { color: '#e0e0e0' }, tickfont: { color: '#b0b0b0' }, gridcolor: '#333', backgroundcolor: '#121318', zeroline: true, zerolinewidth: 2, zerolinecolor: '#888' },
            yaxis: { title: 'Emotion (Y)', titlefont: { color: '#e0e0e0' }, tickfont: { color: '#b0b0b0' }, gridcolor: '#333', backgroundcolor: '#121318', zeroline: true, zerolinewidth: 2, zerolinecolor: '#888' },
            zaxis: { title: 'Topic (Z)', titlefont: { color: '#e0e0e0' }, tickfont: { color: '#b0b0b0' }, gridcolor: '#333', backgroundcolor: '#121318', zeroline: true, zerolinewidth: 2, zerolinecolor: '#888' },
            camera: { eye: { x: 1.5, y: 1.5, z: 1.3 }, center: { x: 0, y: 0, z: 0 }, up: { x: 0, y: 0, z: 1 } },
            bgcolor: '#121318',
          },
          margin: { l: 0, r: 0, b: 0, t: 45 },
          hovermode: 'closest',
          showlegend: false,
        },
      },
      {
        title: 'Meaning vs Emotion',
        traces: [
          makeLineTrace(lineX, lineY, undefined, 'scatter'),
          makeNodeTrace(translatedXValues, translatedYValues, undefined, 'scatter'),
          makePrimeTrace(translatedXValues, translatedYValues, undefined, 'scatter'),
        ].filter(Boolean),
        layout: {
          title: { text: 'Meaning vs Emotion', font: { size: 16, color: '#e0e0e0', family: 'Arial, sans-serif' } },
          paper_bgcolor: '#121318',
          plot_bgcolor: '#121318',
          xaxis: { title: 'Meaning (X)', titlefont: { color: '#e0e0e0' }, tickfont: { color: '#b0b0b0' }, gridcolor: '#333', zeroline: true, zerolinewidth: 2, zerolinecolor: '#888' },
          yaxis: { title: 'Emotion (Y)', titlefont: { color: '#e0e0e0' }, tickfont: { color: '#b0b0b0' }, gridcolor: '#333', zeroline: true, zerolinewidth: 2, zerolinecolor: '#888' },
          margin: { l: 40, r: 20, b: 40, t: 45 },
          hovermode: 'closest',
          showlegend: false,
        },
      },
      {
        title: 'Meaning vs Topic',
        traces: [
          makeLineTrace(lineX, lineZ, undefined, 'scatter'),
          makeNodeTrace(translatedXValues, translatedZValues, undefined, 'scatter'),
          makePrimeTrace(translatedXValues, translatedZValues, undefined, 'scatter'),
        ].filter(Boolean),
        layout: {
          title: { text: 'Meaning vs Topic', font: { size: 16, color: '#e0e0e0', family: 'Arial, sans-serif' } },
          paper_bgcolor: '#121318',
          plot_bgcolor: '#121318',
          xaxis: { title: 'Meaning (X)', titlefont: { color: '#e0e0e0' }, tickfont: { color: '#b0b0b0' }, gridcolor: '#333', zeroline: true, zerolinewidth: 2, zerolinecolor: '#888' },
          yaxis: { title: 'Topic (Z)', titlefont: { color: '#e0e0e0' }, tickfont: { color: '#b0b0b0' }, gridcolor: '#333', zeroline: true, zerolinewidth: 2, zerolinecolor: '#888' },
          margin: { l: 40, r: 20, b: 40, t: 45 },
          hovermode: 'closest',
          showlegend: false,
        },
      },
      {
        title: 'Emotion vs Topic',
        traces: [
          makeLineTrace(lineY, lineZ, undefined, 'scatter'),
          makeNodeTrace(translatedYValues, translatedZValues, undefined, 'scatter'),
          makePrimeTrace(translatedYValues, translatedZValues, undefined, 'scatter'),
        ].filter(Boolean),
        layout: {
          title: { text: 'Emotion vs Topic', font: { size: 16, color: '#e0e0e0', family: 'Arial, sans-serif' } },
          paper_bgcolor: '#121318',
          plot_bgcolor: '#121318',
          xaxis: { title: 'Emotion (Y)', titlefont: { color: '#e0e0e0' }, tickfont: { color: '#b0b0b0' }, gridcolor: '#333', zeroline: true, zerolinewidth: 2, zerolinecolor: '#888' },
          yaxis: { title: 'Topic (Z)', titlefont: { color: '#e0e0e0' }, tickfont: { color: '#b0b0b0' }, gridcolor: '#333', zeroline: true, zerolinewidth: 2, zerolinecolor: '#888' },
          margin: { l: 40, r: 20, b: 40, t: 45 },
          hovermode: 'closest',
          showlegend: false,
        },
      },
    ];

    const config = {
      responsive: true,
      displayModeBar: false,
      displaylogo: false,
    };

    const viewIndexMap = {
      '3d': 0,
      'meaning-emotion': 1,
      'meaning-topic': 2,
      'emotion-topic': 3,
    };

    const selectedIndex = viewIndexMap[selectedView];
    const selectedChart = chartConfigs[selectedIndex];

    if (plotContainerRefs.current[0] && selectedChart) {
      const chartDiv = plotContainerRefs.current[0];
      Plotly.newPlot(chartDiv, selectedChart.traces, selectedChart.layout, config);

      chartDiv.on('plotly_click', (data) => {
        const clickedId = data.points?.[0]?.customdata;
        if (clickedId != null) {
          setPrimeShabadId(clickedId);
        }
      });
    }

    return () => {
      plotContainerRefs.current.forEach((container) => {
        if (container) {
          Plotly.purge(container);
        }
      });
    };
  }, [primeShabadId, setPrimeShabadId, shabadDataPoints, selectedView]);

  return (
    <div>
      <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <label htmlFor="graph-view-selector" style={{ fontWeight: 'bold', color: '#e2e8f0' }}>
          Graph View:
        </label>
        <select
          id="graph-view-selector"
          value={selectedView}
          onChange={(e) => onViewChange(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '6px',
            border: '1px solid #3f4254',
            backgroundColor: '#262833',
            color: '#ffffff',
            fontSize: '14px',
            cursor: 'pointer',
            fontWeight: '500',
          }}
        >
          <option value="3d">3D Space (All Dimensions)</option>
          <option value="meaning-emotion">2D: Meaning vs Emotion</option>
          <option value="meaning-topic">2D: Meaning vs Topic</option>
          <option value="emotion-topic">2D: Emotion vs Topic</option>
        </select>
      </div>
      <div style={{ border: '1px solid #2e303d', borderRadius: '8px', overflow: 'hidden', backgroundColor: '#121318' }}>
        <div style={{ padding: '10px', backgroundColor: '#121318' }}>
          <div ref={(element) => { plotContainerRefs.current[0] = element; }} style={{ width: '100%', height: selectedView === '3d' ? '500px' : '420px' }} />
        </div>
      </div>
    </div>
  );
};

export default ShabadGraph3D;
