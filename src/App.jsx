import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css'; 

// Define the base URL for your FastAPI backend
const API_BASE_URL = 'http://127.0.0.1:8000';

function App() {
  // --- Input State ---
  const [destination, setDestination] = useState('');
  const [days, setDays] = useState(3);
  const [interests, setInterests] = useState(''); 
  const [isFormValid, setIsFormValid] = useState(false);

  // --- Output & Status State ---
  const [itinerary, setItinerary] = useState(null);
  const [currentWeather, setCurrentWeather] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [saveStatus, setSaveStatus] = useState(null);

  // Simple validation check (enables/disables the button)
  useEffect(() => {
    setIsFormValid(destination.trim() !== '' && days > 0);
  }, [destination, days]);

  // --- API Functions ---

  // 1. Fetch live weather for the current destination
  const fetchWeather = async (city) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/weather/${city}`);
      setCurrentWeather(response.data);
    } catch (err) {
      console.error('Weather API Error:', err);
      // Fail silently if weather check fails, but log it
      setCurrentWeather({ error: `Could not fetch live weather for ${city}.` });
    }
  };

  // 2. Main Itinerary Generation
  const handleSubmit = async (e) => {
    e.preventDefault();

    setIsLoading(true);
    setItinerary(null);
    setError(null);
    setCurrentWeather(null);
    setSaveStatus(null);
    
    // Prepare data
    const interestsArray = interests.split(',').map(item => item.trim()).filter(item => item.length > 0);
    const payload = {
      destination: destination,
      days: parseInt(days),
      interests: interestsArray
    };

    // Trigger weather fetch immediately (asynchronously, non-blocking)
    fetchWeather(destination);

    try {
      const response = await axios.post(`${API_BASE_URL}/chatbot/`, payload);
      setItinerary({
          text: response.data.itinerary,
          destination: destination,
          days: parseInt(days)
      });
      
    } catch (err) {
      console.error('AI API Error:', err.response ? err.response.data : err.message);
      const errorMessage = err.response && err.response.data && err.response.data.detail
        ? err.response.data.detail
        : 'Failed to generate itinerary. Check backend logs for API key issues.';
      setError(errorMessage);

    } finally {
      setIsLoading(false);
    }
  };
  
  // 3. Save to CosmosDB
  const handleSaveItinerary = async () => {
    if (!itinerary || !itinerary.text) return;
    
    setSaveStatus('Saving...');
    
    // NOTE: In a real app, 'user' would come from an authentication service.
    const savePayload = {
      user: 'guest_user_bikram', 
      destination: itinerary.destination,
      days: itinerary.days,
      activities: itinerary.text.substring(0, 200), // Save a snippet or entire text
      itinerary: itinerary.text
    };

    try {
        const response = await axios.post(`${API_BASE_URL}/itinerary/`, savePayload);
        if (response.status === 200) {
            setSaveStatus(`Saved successfully! ID: ${response.data.itinerary_id.substring(0, 8)}...`);
        }
    } catch (err) {
        console.error('CosmosDB Save Error:', err);
        setSaveStatus('Save Failed. Check backend for CosmosDB connection error.');
    }
  };

  // Helper function to format the plain text itinerary into HTML paragraphs
  const formatItinerary = (text) => {
    if (!text) return null;
    return text.split('\n').map((line, index) => (
      <p key={index}>
        {/* Simple heuristic to bold headings like Day X or City */}
        {line.startsWith('Day') || line.startsWith('City') ? <strong>{line}</strong> : line}
      </p>
    ));
  };

  // --- Rendering ---
  return (
    <div className="app-container">
      
      {/* LEFT COLUMN: VISUAL/WELCOME SECTION */}
      <div className="visual-section">
        <div className="weather-status-box">
           {currentWeather ? (
                <>
                    <h3>{currentWeather.city || destination} Status</h3>
                    {currentWeather.error ? (
                        <p className="weather-error">{currentWeather.error}</p>
                    ) : (
                        <p>{currentWeather.temperature}°C, {currentWeather.weather}</p>
                    )}
                </>
            ) : (
                <p>Status: Fetching live data...</p>
            )}
        </div>
        <div className="welcome-text">
            <h2>WANDER: AI Travel Planner</h2>
            <p>FastAPI Backend • Gemini AI • CosmosDB</p>
        </div>
      </div>

      {/* RIGHT COLUMN: FORM AND RESULTS AREA */}
      <div className="form-container">
        <h1 className="ai-title">Plan Your Trip</h1>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="input-form">
          <label>
            Destination:
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              required
              placeholder="e.g., Kyoto, Japan"
            />
          </label>
          
          <label>
            Days:
            <input
              type="number"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              min="1"
              max="30"
              required
            />
          </label>
          
          <label>
            Interests (comma-separated):
            <input
              type="text"
              value={interests}
              placeholder="history, food, nightlife"
              onChange={(e) => setInterests(e.target.value)}
            />
          </label>
          
          <button type="submit" disabled={isLoading || !isFormValid}>
            {isLoading ? 'Generating Itinerary...' : 'Generate Itinerary'}
          </button>
        </form>

        {/* Results and Feedback Area */}
        <div className="results-area">
          {error && <div className="error-message">{error}</div>}
          
          {itinerary && (
            <div className="itinerary-card">
              <h2>Itinerary for {itinerary.destination}</h2>
              <div className="itinerary-output">
                {formatItinerary(itinerary.text)}
              </div>
              
              <button 
                onClick={handleSaveItinerary}
                disabled={saveStatus === 'Saving...'}
                className="save-button"
              >
                {saveStatus || 'Save to CosmosDB'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
