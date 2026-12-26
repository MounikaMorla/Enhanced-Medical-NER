import { useState, useEffect } from 'react';
import { Stethoscope, Loader2, AlertCircle } from 'lucide-react';

interface Entity {
  entity_group: string;
  word: string;
  start: number;
  end: number;
  score: number;
}

const HF_API_TOKEN = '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';
const HF_MODEL = 'blaze999/Medical-NER';


const COLOR_PALETTE = [
  'text-red-600 bg-red-100',
  'text-blue-600 bg-blue-100',
  'text-green-600 bg-green-100',
  'text-orange-600 bg-orange-100',
  'text-purple-600 bg-purple-100',
  'text-pink-600 bg-pink-100',
  'text-indigo-600 bg-indigo-100',
  'text-teal-600 bg-teal-100',
  'text-cyan-600 bg-cyan-100',
  'text-amber-600 bg-amber-100',
];

const getColorForEntity = (entityType: string, entityMap: Map<string, string>): string => {
  if (!entityMap.has(entityType)) {
    const colorIndex = entityMap.size % COLOR_PALETTE.length;
    entityMap.set(entityType, COLOR_PALETTE[colorIndex]);
  }
  return entityMap.get(entityType)!;
};

function App() {
  const [text, setText] = useState('');
  const [entities, setEntities] = useState<Entity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (text.trim()) {
        analyzeText();
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [text]);

  const analyzeText = async () => {
    if (!text.trim()) {
      setError('Please enter some text to analyze');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `https://api-inference.huggingface.co/models/${HF_MODEL}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${HF_API_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ inputs: text }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (errorData.error && errorData.error.includes('loading')) {
          throw new Error('Model is loading. Please wait a moment and try again.');
        }
        throw new Error('Failed to analyze text. Please try again.');
      }

      const result = await response.json();

      if (Array.isArray(result) && result.length > 0) {
        setEntities(result);
      } else {
        setEntities([]);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setEntities([]);
    } finally {
      setLoading(false);
    }
  };

  const highlightEntities = () => {
    if (entities.length === 0) return text;

    let result = '';
    let lastIndex = 0;

    const sortedEntities = [...entities].sort((a, b) => a.start - b.start);
    const entityColorMap = new Map<string, string>();

    sortedEntities.forEach((entity) => {
      if (entity.start >= lastIndex) {
        result += text.substring(lastIndex, entity.start);

        const entityType = entity.entity_group.toUpperCase();
        const colorClass = getColorForEntity(entityType, entityColorMap);
        result += `<span class="px-1.5 py-0.5 rounded font-semibold ${colorClass}" title="${entityType} (${(entity.score * 100).toFixed(1)}%)">${entity.word}</span>`;

        lastIndex = entity.end;
      }
    });

    result += text.substring(lastIndex);
    return result;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <Stethoscope className="w-10 h-10 text-blue-600" />
            <h1 className="text-4xl font-bold text-gray-900">Medical NER</h1>
          </div>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Extract and identify medical entities from clinical text in real-time
          </p>
        </div>

        {/* Input Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <label htmlFor="medical-text" className="block text-sm font-semibold text-gray-700 mb-2">
            Enter Medical Text
          </label>
          <textarea
            id="medical-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-48 p-4 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-gray-800 leading-relaxed"
            placeholder="Paste medical notes, clinical text, or patient records here..."
          />

          {loading && (
            <div className="flex items-center gap-2 text-blue-600 mt-4">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm font-medium">Analyzing in real-time...</span>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Results Section */}
        {entities.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Analysis Results</h2>
            <div
              className="p-6 bg-gray-50 rounded-lg leading-relaxed text-gray-800 text-lg"
              dangerouslySetInnerHTML={{ __html: highlightEntities() }}
            />

            <div className="mt-6 pt-6 border-t border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">
                Detected: {entities.length} {entities.length === 1 ? 'entity' : 'entities'}
              </h3>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set(entities.map(e => e.entity_group.toUpperCase()))).map((entityType, index) => {
                  const entityColorMap = new Map<string, string>();
                  Array.from(new Set(entities.map(e => e.entity_group.toUpperCase()))).forEach((type, idx) => {
                    entityColorMap.set(type, COLOR_PALETTE[idx % COLOR_PALETTE.length]);
                  });
                  return (
                    <span
                      key={entityType}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium ${entityColorMap.get(entityType)}`}
                    >
                      {entityType}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default App;
