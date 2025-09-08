import { createContext, useContext, useState, useEffect } from "react";

const LightStateContext = createContext();

export const LightStateProvider = ({ children }) => {
  const [lightStates, setLightStates] = useState(() => {
    try {
      const saved = localStorage.getItem("lightStates");
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.error("Error loading lightStates:", e);
      return {};
    }
  });

  const [lightHistory, setLightHistory] = useState(() => {
    try {
      const saved = localStorage.getItem("lightHistory");
      return saved && saved !== "undefined" ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Error loading lightHistory:", e);
      return [];
    }
  });

  const [currentEvents, setCurrentEvents] = useState(() => {
    try {
      const saved = localStorage.getItem("currentEvents");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Error loading currentEvents:", e);
      return [];
    }
  });

  const [completedEvents, setCompletedEvents] = useState(() => {
    try {
      const saved = localStorage.getItem("completedEvents");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Error loading completedEvents:", e);
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("lightStates", JSON.stringify(lightStates));
    } catch (e) {
      console.error("Error saving lightStates:", e);
    }
  }, [lightStates]);

  useEffect(() => {
    try {
      localStorage.setItem("lightHistory", JSON.stringify(lightHistory || []));
    } catch (e) {
      console.error("Error saving lightHistory:", e);
    }
  }, [lightHistory]);

  useEffect(() => {
    try {
      localStorage.setItem("currentEvents", JSON.stringify(currentEvents));
    } catch (e) {
      console.error("Error saving currentEvents:", e);
    }
  }, [currentEvents]);

  useEffect(() => {
    try {
      localStorage.setItem("completedEvents", JSON.stringify(completedEvents));
    } catch (e) {
      console.error("Error saving completedEvents:", e);
    }
  }, [completedEvents]);

  const syncLightStatesWithSchedule = (now = new Date()) => {
    const newLightStates = { ...lightStates };
    const eventsToRemove = [];
    const newHistory = [];

    currentEvents.forEach((event) => {
      const lightId = event.extendedProps?.lightId;
      const eventStart = new Date(event.start);
      const eventEnd = event.end ? new Date(event.end) : null;

      if (!newLightStates[lightId]) return;

      if (event.extendedProps.action === "on" && eventEnd && now >= eventEnd) {
        newLightStates[lightId].isOn = false;
        newLightStates[lightId].lastOffEvent = now.toISOString();
        if (!completedEvents.some((c) => c.id === event.id)) {
          eventsToRemove.push(event);
          newHistory.push({
            lightId,
            action: "on",
            start: eventStart,
            end: eventEnd,
            duration: (eventEnd - eventStart) / (1000 * 60),
            timestamp: now,
          });
        }
      } else if (event.extendedProps.action === "off" && now >= eventStart) {
        newLightStates[lightId].isOn = false;
        newLightStates[lightId].lastOffEvent = now.toISOString();
        if (!completedEvents.some((c) => c.id === event.id)) {
          eventsToRemove.push(event);
          newHistory.push({
            lightId,
            action: "off",
            start: eventStart,
            end: eventStart,
            duration: 0,
            timestamp: now,
          });
        }
      }
    });

    if (eventsToRemove.length > 0) {
      setCompletedEvents((prev) => [...prev, ...eventsToRemove]);
      setLightHistory((prev) => [...prev, ...newHistory]);
      setCurrentEvents((prev) => prev.filter((event) => !eventsToRemove.some((c) => c.id === event.id)));
    }

    Object.keys(newLightStates).forEach((lightId) => {
      const relevantEvents = currentEvents
        .filter((event) => event.extendedProps?.lightId === lightId)
        .sort((a, b) => new Date(b.start) - new Date(a.start));

      if (relevantEvents.length > 0) {
        const latestEvent = relevantEvents[0];
        const eventStart = new Date(latestEvent.start);
        const eventEnd = latestEvent.end ? new Date(latestEvent.end) : null;

        if (
          latestEvent.extendedProps.action === "on" &&
          now >= eventStart &&
          (!eventEnd || now < eventEnd)
        ) {
          newLightStates[lightId].isOn = true;
        } else if (latestEvent.extendedProps.action === "off" && now >= eventStart) {
          newLightStates[lightId].isOn = false;
          newLightStates[lightId].lastOffEvent = now.toISOString();
        }
      }
    });

    if (JSON.stringify(newLightStates) !== JSON.stringify(lightStates)) {
      setLightStates(newLightStates);
    }

    return currentEvents.filter((event) => {
      const start = new Date(event.start);
      const end = event.end ? new Date(event.end) : null;
      return (
        (event.extendedProps.action === "on" && start <= now && (!end || end > now)) ||
        (event.extendedProps.action === "off" && start > now)
      );
    });
  };

  return (
    <LightStateContext.Provider
      value={{
        lightStates,
        setLightStates,
        lightHistory,
        setLightHistory,
        currentEvents,
        setCurrentEvents,
        completedEvents,
        setCompletedEvents,
        syncLightStatesWithSchedule,
      }}
    >
      {children}
    </LightStateContext.Provider>
  );
};

export const useLightState = () => {
  const context = useContext(LightStateContext);
  if (!context) {
    throw new Error("useLightState must be used within a LightStateProvider");
  }
  return context;
};