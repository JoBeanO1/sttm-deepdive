import { useMemo, useState } from 'react';
import { getEmbedding, calculateCosineSimilarity, calculateShabad3DCoordinates } from './semanticEngine';
import { fetchShabadsByQuery, fetchShabadPool, fetchRandomShabadPool } from './api.js';
import ShabadGraph3D from './ShabadGraph3D.jsx';
import PunjabiKeyboard from './PunjabiKeyboard.jsx';

function App() {
  const [textA, setTextA] = useState('Wind, water and fire abide in the Fear of God.');

  const [graphDataPoints, setGraphDataPoints] = useState([]);
  const [primeShabadId, setPrimeShabadId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [addNear, setAddNear] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [graphLoading, setGraphLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedView, setSelectedView] = useState('3d');

  async function handleGenerate3DMap() {
    setGraphLoading(true);
    setError(null);
    setGraphDataPoints([]);

    try {
      const pool = searchQuery.trim()
        ? await fetchShabadsByQuery(searchQuery, addNear)
        : await fetchShabadPool(1, 15);

      if (!pool || pool.length === 0) {
        throw new Error('No valid Shabad lines retrieved for this selection.');
      }

      const processedPoints = [];
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

      for (let i = 0; i < pool.length; i++) {
        const shabad = pool[i];

        console.log(`Processing Shabad ${shabad.id} of ${pool.length}...`);
        const coords = await calculateShabad3DCoordinates(shabad.lines, textA);

        processedPoints.push({
          id: shabad.id,
          firstLine: shabad.lines[0] || 'Empty Shabad',
          firstGurmukhi: shabad.gurmukhiLines?.[0] || '',
          coords,
        });

        await sleep(250);
      }

      console.log('All 3D Points Mapped Successfully:', processedPoints);
      setPrimeShabadId(processedPoints[0]?.id ?? null);
      setGraphDataPoints(processedPoints);
    } catch (err) {
      console.error('3D Engine Crash:', err);
      setError(`3D Engine Error: ${err.message || 'Hugging Face tier throttling encountered. Please wait a minute and try again.'}`);
    } finally {
      setGraphLoading(false);
    }
  }

  async function handleGenerateRandomMap() {
    setGraphLoading(true);
    setError(null);
    setGraphDataPoints([]);
    setSearchQuery('');

    try {
      const pool = await fetchRandomShabadPool(15);
      const processedPoints = [];
      const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

      for (let i = 0; i < pool.length; i++) {
        const shabad = pool[i];

        console.log(`Processing Random Shabad ${shabad.id} of ${pool.length}...`);
        const coords = await calculateShabad3DCoordinates(shabad.lines, textA);

        processedPoints.push({
          id: shabad.id,
          firstLine: shabad.lines[0] || 'Empty Shabad',
          firstGurmukhi: shabad.gurmukhiLines?.[0] || '',
          coords,
        });

        await sleep(250);
      }

      console.log('All Random 3D Points Mapped Successfully:', processedPoints);
      setPrimeShabadId(processedPoints[0]?.id ?? null);
      setGraphDataPoints(processedPoints);
    } catch (err) {
      console.error('Random 3D Engine Crash:', err);
      setError(`3D Engine Error: ${err.message || 'Hugging Face tier throttling encountered. Please wait a minute and try again.'}`);
    } finally {
      setGraphLoading(false);
    }
  }

  const handleRemoveShabad = (idToRemove) => {
    setGraphDataPoints((prev) => {
      const updated = prev.filter((p) => p.id !== idToRemove);
      if (primeShabadId === idToRemove && updated.length > 0) {
        setPrimeShabadId(updated[0].id);
      }
      return updated;
    });
  };

  const rankedDistances = useMemo(() => {
    if (!graphDataPoints.length) {
      return {
        primeShabad: null,
        distance3D: [],
        distanceME: [],
        distanceMT: [],
        distanceET: [],
      };
    }

    const resolvedPrime = graphDataPoints.find((point) => point.id === primeShabadId) || graphDataPoints[0];
    const others = graphDataPoints.filter((point) => point.id !== resolvedPrime.id);

    const buildRankedList = (distanceFn) => others
      .map((point) => ({ ...point, distance: distanceFn(point, resolvedPrime) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 10);

    return {
      primeShabad: resolvedPrime,
      distance3D: buildRankedList((point, origin) => Math.sqrt(
        Math.pow(point.coords.x - origin.coords.x, 2) +
        Math.pow(point.coords.y - origin.coords.y, 2) +
        Math.pow(point.coords.z - origin.coords.z, 2)
      )),
      distanceME: buildRankedList((point, origin) => Math.sqrt(
        Math.pow(point.coords.x - origin.coords.x, 2) +
        Math.pow(point.coords.y - origin.coords.y, 2)
      )),
      distanceMT: buildRankedList((point, origin) => Math.sqrt(
        Math.pow(point.coords.x - origin.coords.x, 2) +
        Math.pow(point.coords.z - origin.coords.z, 2)
      )),
      distanceET: buildRankedList((point, origin) => Math.sqrt(
        Math.pow(point.coords.y - origin.coords.y, 2) +
        Math.pow(point.coords.z - origin.coords.z, 2)
      )),
    };
  }, [graphDataPoints, primeShabadId]);

  return (
    <div style={{
      backgroundColor: '#121318',
      color: '#e2e8f0',
      minHeight: '100vh',
      width: '100%',
      margin: 0,
      padding: '40px 20px',
      boxSizing: 'border-box',
      fontFamily: 'system-ui, sans-serif'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        width: '100%'
      }}>
        <h1 style={{ color: '#ffffff', marginBottom: '5px' }}>Chubhi AI Dashboard</h1>
      <p style={{ color: '#94a3b8', marginTop: '0', marginBottom: '20px' }}>Multi-Dimensional Semantic Analysis Ecosystem</p>
      <hr style={{ border: '0', borderTop: '1px solid #2e303d', margin: '20px 0' }} />

      {error && (
        <div style={{ padding: '15px', backgroundColor: '#2d1b1b', color: '#fca5a5', borderRadius: '6px', marginBottom: '20px', border: '1px solid #7f1d1d' }}>
          <strong>Error Encountered:</strong> {error}
        </div>
      )}

      <div style={{ border: '1px solid #2e303d', borderRadius: '8px', padding: '20px', backgroundColor: '#1c1d24', color: '#e2e8f0', marginBottom: '30px' }}>
        <h3 style={{ color: '#ffffff' }}>📊 Chubhi 3D Semantic Space Map</h3>
        <p style={{ color: '#94a3b8', fontSize: '14px' }}>
          Clicking the button below will execute a batch fetch of Shabads 1-15 from BaniDB, calculate their coordinate positions relative to the Meaning, Emotion, and Topic anchors, and project them into an interactive semantic universe.
        </p>

        <div style={{ marginBottom: '16px' }}>
          <h4 style={{ marginBottom: '8px', color: '#ffffff' }}>🔍 Dynamic Shabad Search</h4>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for a Shabad concept or term"
              style={{ flex: '1', minWidth: '260px', padding: '10px 12px', borderRadius: '6px', border: '1px solid #3f4254', fontSize: '14px', backgroundColor: '#262833', color: '#ffffff' }}
            />
            <button
              type="button"
              onClick={() => setShowKeyboard((prev) => !prev)}
              style={{ backgroundColor: '#374151', color: '#fff', border: '0', padding: '10px 14px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              {showKeyboard ? 'Hide ⌨️' : '⌨️ Punjabi Keyboard'}
            </button>
            <label style={{ marginLeft: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 'bold', cursor: 'pointer', color: '#e2e8f0' }}>
              <input
                type="checkbox"
                checked={addNear}
                onChange={(e) => setAddNear(e.target.checked)}
              />
              🔗 Add Near (Fetch Surrounding Shabads)
            </label>
          </div>
          {showKeyboard && (
            <div style={{ marginTop: '12px' }}>
              <PunjabiKeyboard
                onKeyPress={(char) => setSearchQuery((prev) => prev + char)}
                onBackspace={() => setSearchQuery((prev) => prev.slice(0, -1))}
              />
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button style={{ backgroundColor: '#2ecc71', color: '#fff', border: '0', padding: '12px 24px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }} onClick={handleGenerate3DMap} disabled={graphLoading}>
            {graphLoading ? 'Mapping Database Pool...' : 'Generate 3D Cluster Space'}
          </button>
          <button onClick={handleGenerateRandomMap} disabled={graphLoading} style={{ backgroundColor: '#9b59b6', color: '#fff', border: '0', padding: '12px 24px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}>
            {graphLoading ? 'Rolling...' : '🎲 Random Shabads'}
          </button>
        </div>

        <div style={{ marginTop: '25px' }}>
          {graphLoading && <p style={{ fontStyle: 'italic', color: '#94a3b8' }}>Generating vector positions. Connecting to Hugging Face inference endpoints...</p>}

          {!graphLoading && graphDataPoints.length > 0 && (
            <div>
              <h4 style={{ marginBottom: '10px', color: '#ffffff' }}>Interactive Model Output:</h4>
              <ShabadGraph3D shabadDataPoints={graphDataPoints} primeShabadId={primeShabadId} setPrimeShabadId={setPrimeShabadId} selectedView={selectedView} onViewChange={setSelectedView} />

              <div style={{ marginTop: '30px' }}>
                <div style={{ marginBottom: '15px', padding: '12px 14px', borderRadius: '8px', background: '#1a233a', border: '1px solid #3b82f6', color: '#e2e8f0' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#93c5fd', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Prime Shabad Origin</div>
                  <div style={{ marginTop: '4px', fontSize: '18px', fontWeight: '700', color: '#ffffff' }}>
                    {rankedDistances.primeShabad ? `Shabad #${rankedDistances.primeShabad.id}` : 'Awaiting selection'}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ flex: 1 }}>
                      {rankedDistances.primeShabad?.firstGurmukhi && (
                        <div style={{ marginTop: '6px', fontSize: '18px', fontWeight: 'bold', color: '#60a5fa', fontFamily: 'system-ui, sans-serif' }}>
                          {rankedDistances.primeShabad.firstGurmukhi}
                        </div>
                      )}
                      <div style={{ marginTop: '4px', color: '#e2e8f0', fontSize: '14px' }}>
                        {rankedDistances.primeShabad?.firstLine || 'Select a point from the graph or a ranked list to change the anchor.'}
                      </div>
                    </div>
                    {rankedDistances.primeShabad && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveShabad(rankedDistances.primeShabad.id);
                        }}
                        title="Remove from graph"
                        style={{
                          backgroundColor: 'transparent',
                          border: '1px solid #ef4444',
                          color: '#ef4444',
                          borderRadius: '50%',
                          width: '24px',
                          height: '24px',
                          cursor: 'pointer',
                          fontWeight: 'bold',
                          fontSize: '12px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginLeft: '8px',
                          flexShrink: 0,
                        }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '16px' }}>
                  {[
                    selectedView === '3d' && { title: 'Top 3D Matches (Overall)', items: rankedDistances.distance3D },
                    (selectedView === '3d' || selectedView === 'meaning-emotion') && { title: 'Top Meaning + Emotion', items: rankedDistances.distanceME },
                    (selectedView === '3d' || selectedView === 'meaning-topic') && { title: 'Top Meaning + Topic', items: rankedDistances.distanceMT },
                    (selectedView === '3d' || selectedView === 'emotion-topic') && { title: 'Top Emotion + Topic', items: rankedDistances.distanceET },
                  ].filter(Boolean).map((list) => (
                    <div key={list.title} style={{ border: '1px solid #33364d', borderRadius: '8px', padding: '12px', backgroundColor: '#222430', color: '#e2e8f0' }}>
                      <h5 style={{ margin: '0 0 10px', color: '#f8fafc' }}>{list.title}</h5>
                      <div style={{ display: 'grid', gap: '8px' }}>
                        {list.items.map((point, index) => (
                          <button
                            key={point.id}
                            type="button"
                            onClick={() => setPrimeShabadId(point.id)}
                            onMouseEnter={(event) => {
                              event.currentTarget.style.transform = 'translateY(-1px)';
                              event.currentTarget.style.boxShadow = '0 4px 10px rgba(0,0,0,0.25)';
                              event.currentTarget.style.backgroundColor = '#2c2f40';
                            }}
                            onMouseLeave={(event) => {
                              event.currentTarget.style.transform = 'translateY(0)';
                              event.currentTarget.style.boxShadow = 'none';
                              event.currentTarget.style.backgroundColor = '#222430';
                            }}
                            style={{
                              textAlign: 'left',
                              padding: '8px 10px',
                              border: '1px solid #33364d',
                              borderRadius: '6px',
                              backgroundColor: '#222430',
                              color: '#e2e8f0',
                              cursor: 'pointer',
                              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '700', color: '#60a5fa', marginBottom: '2px' }}>#{index + 1} · Shabad #{point.id}</div>
                                <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '2px' }}>Distance: {point.distance.toFixed(4)}</div>
                                {point.firstGurmukhi && (
                                  <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#f59e0b', marginBottom: '4px', fontFamily: 'system-ui, sans-serif' }}>
                                    {point.firstGurmukhi}
                                  </div>
                                )}
                                <div style={{ fontSize: '13px', color: '#e2e8f0', lineHeight: '1.4' }}>{point.firstLine}</div>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveShabad(point.id);
                                }}
                                title="Remove from graph"
                                style={{
                                  backgroundColor: 'transparent',
                                  border: '1px solid #ef4444',
                                  color: '#ef4444',
                                  borderRadius: '50%',
                                  width: '24px',
                                  height: '24px',
                                  cursor: 'pointer',
                                  fontWeight: 'bold',
                                  fontSize: '12px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  marginLeft: '8px',
                                  flexShrink: 0,
                                }}
                              >
                                ✕
                              </button>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}

export default App;
