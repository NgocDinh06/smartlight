import { useEffect, useState } from "react";
import { Box, Typography, useTheme, Button, TextField, Alert, Slider, Select, MenuItem } from "@mui/material";
import { tokens } from "../../theme";
import { useLightState } from "../../hooks/useLightState";
import Header from "../../components/Header";
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";

const API_BASE = process.env.REACT_APP_API_BASE || "/api";

const LightControl = () => {
  const theme = useTheme();
  const colors = tokens(theme.palette.mode);
  const { lightStates, setLightStates, lightHistory, setLightHistory, syncLightStatesWithSchedule } = useLightState();
  const [localBrightness, setLocalBrightness] = useState({});
  const [newLightName, setNewLightName] = useState("");
  const [newLightLocation, setNewLightLocation] = useState("");
  const [newLightMac, setNewLightMac] = useState("");
  const [pendingDevices, setPendingDevices] = useState([]);
  const [newLat, setNewLat] = useState("");
  const [newLng, setNewLng] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("accessToken");

  // -- API helpers --
  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  });

  const fetchDevices = async () => {
    try {
      const res = await fetch(`${API_BASE}/devices`, { headers: authHeaders() });
      if (!res.ok) throw new Error(`GET /devices ${res.status}`);
      const data = await res.json();
      if (!data.ok) throw new Error("API get devices failed");

      const mapped = {};
      data.devices.forEach((d) => {
        mapped[d.deviceId] = {
          isOn: !!d.relay,
          brightness: d.brightness || 50,
          name: d.name,
          location: d.location || "",
          deviceId: d.deviceId,
          lat: 0, // Giá trị mặc định, cập nhật nếu backend hỗ trợ
          lng: 0,
          currentSensor: 0,
          lightSensor: 0,
          manualOverride: false,
          lastOffEvent: null,
          lastManualAction: null,
        };
      });
      setLightStates(mapped);
    } catch (e) {
      console.error(e);
      setError(e.message);
    }
  };

  const fetchPendingDevices = async () => {
    try {
      const res = await fetch(`${API_BASE}/devices/pending`, { headers: authHeaders() });
      if (!res.ok) throw new Error(`GET /devices/pending ${res.status}`);
      const data = await res.json();
      if (!data.ok) throw new Error("API get pending devices failed");
      setPendingDevices(data.devices);
    } catch (e) {
      console.error(e);
      setError(e.message);
    }
  };

  const apiAddDevice = async (name, location, mac) => {
    const res = await fetch(`${API_BASE}/devices`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ name, location, mac }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.message || "Thêm thiết bị thất bại");
    return data.device;
  };

  const apiDeleteDevice = async (deviceId) => {
    const res = await fetch(`${API_BASE}/devices/${deviceId}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.message || "Xóa thiết bị thất bại");
  };

  const apiToggle = async (deviceId, on) => {
    const res = await fetch(`${API_BASE}/devices/${deviceId}/toggle`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ action: on ? "ON" : "OFF" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.message || "Gửi lệnh bật/tắt thất bại");
  };

  // Lưu ý: Backend hiện không có API /devices/:id/brightness, nên tạm bỏ hoặc lưu vào LightStatus nếu cần
  const apiBrightness = async (deviceId, value) => {
    // Nếu backend không hỗ trợ, chỉ cập nhật cục bộ hoặc thêm API mới sau
    console.warn("API /devices/:id/brightness not implemented in backend");
  };

  // -- Lifecycle --
  useEffect(() => {
    if (!token) {
      setError("Bạn chưa đăng nhập.");
      return;
    }
    fetchDevices();
    fetchPendingDevices();
  }, []);

  // -- UI handlers --
  const handleAddLight = async () => {
    try {
      if (!newLightName.trim() || !newLightMac) {
        setError("Vui lòng nhập tên và chọn địa chỉ MAC!");
        return;
      }
      const lat = parseFloat(newLat);
      const lng = parseFloat(newLng);
      if (isNaN(lat) || lat < -90 || lat > 90) {
        setError("Vĩ độ phải từ -90 đến 90!");
        return;
      }
      if (isNaN(lng) || lng < -180 || lng > 180) {
        setError("Kinh độ phải từ -180 đến 180!");
        return;
      }

      const d = await apiAddDevice(newLightName.trim(), newLightLocation.trim(), newLightMac);
      const now = new Date();
      setLightStates((prev) => ({
        ...prev,
        [d.deviceId]: {
          isOn: false,
          brightness: 50,
          name: d.name,
          location: d.location || "",
          deviceId: d.deviceId,
          lat,
          lng,
          currentSensor: 0,
          lightSensor: 0,
          manualOverride: false,
          lastOffEvent: null,
          lastManualAction: null,
        },
      }));
      setLightHistory((prev) => [
        ...prev,
        {
          lightId: d.deviceId,
          action: "added",
          start: now,
          end: now,
          duration: 0,
          timestamp: now,
        },
      ]);
      setPendingDevices((prev) => prev.filter((dev) => dev.deviceId !== newLightMac));
      setNewLightName("");
      setNewLightLocation("");
      setNewLightMac("");
      setNewLat("");
      setNewLng("");
      setError("");
      fetchDevices(); // Cập nhật danh sách thiết bị
    } catch (e) {
      setError(e.message);
    }
  };

  const handleDeleteLight = async (lightId) => {
    if (!window.confirm(`Bạn có chắc muốn xóa bóng đèn ${lightId}?`)) return;
    try {
      await apiDeleteDevice(lightId);
      const now = new Date();
      setLightStates((prev) => {
        const newStates = { ...prev };
        delete newStates[lightId];
        return newStates;
      });
      setLightHistory((prev) => [
        ...prev,
        {
          lightId,
          action: "deleted",
          start: now,
          end: now,
          duration: 0,
          timestamp: now,
        },
      ]);
      setLocalBrightness((prev) => {
        const newBrightness = { ...prev };
        delete newBrightness[lightId];
        return newBrightness;
      });
      syncLightStatesWithSchedule(now);
      fetchPendingDevices(); // Cập nhật danh sách pending
    } catch (e) {
      setError(e.message);
    }
  };

  const handleToggleLight = async (lightId) => {
    const newState = !lightStates[lightId].isOn;
    try {
      await apiToggle(lightId, newState);
      const now = new Date();
      setLightStates((prev) => ({
        ...prev,
        [lightId]: {
          ...prev[lightId],
          isOn: newState,
          manualOverride: true,
          lastOffEvent: null,
          lastManualAction: now.toISOString(),
        },
      }));
      setLightHistory((prev) => [
        ...prev,
        {
          lightId,
          action: newState ? "on" : "off",
          start: now,
          end: now,
          duration: 0,
          timestamp: now,
        },
      ]);
      syncLightStatesWithSchedule(now);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleBrightnessChange = (lightId, newValue) => {
    setLocalBrightness((prev) => ({ ...prev, [lightId]: newValue }));
  };

  const handleBrightnessChangeCommitted = async (lightId, newValue) => {
    try {
      await apiBrightness(lightId, newValue);
      const now = new Date();
      setLightStates((prev) => ({
        ...prev,
        [lightId]: {
          ...prev[lightId],
          brightness: newValue,
          manualOverride: true,
          lastOffEvent: null,
          lastManualAction: now.toISOString(),
        },
      }));
      setLightHistory((prev) => [
        ...prev,
        {
          lightId,
          action: `brightness ${newValue}%`,
          start: now,
          end: now,
          duration: 0,
          timestamp: now,
        },
      ]);
      syncLightStatesWithSchedule(now);
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <Box m="20px">
      <Header title="Điều khiển đèn" subtitle="Bật/tắt, điều chỉnh độ sáng và quản lý bóng đèn" />
      <Box mb="20px">
        <Box display="flex" alignItems="center" gap="10px">
          <TextField
            label="Tên thiết bị"
            value={newLightName}
            onChange={(e) => setNewLightName(e.target.value)}
            sx={{ input: { color: colors.grey[100] }, label: { color: colors.grey[300] } }}
          />
          <TextField
            label="Vị trí (tuỳ chọn)"
            value={newLightLocation}
            onChange={(e) => setNewLightLocation(e.target.value)}
            sx={{ input: { color: colors.grey[100] }, label: { color: colors.grey[300] } }}
          />
          <Select
            value={newLightMac}
            onChange={(e) => setNewLightMac(e.target.value)}
            displayEmpty
            sx={{ minWidth: 200, color: colors.grey[100], '.MuiSelect-select': { color: colors.grey[100] } }}
          >
            <MenuItem value="" disabled>Chọn địa chỉ MAC</MenuItem>
            {pendingDevices.map((device) => (
              <MenuItem key={device.deviceId} value={device.deviceId}>
                {device.deviceId}
              </MenuItem>
            ))}
          </Select>
          <TextField
            label="Vĩ độ (lat)"
            value={newLat}
            onChange={(e) => setNewLat(e.target.value)}
            sx={{ input: { color: colors.grey[100] }, label: { color: colors.grey[300] } }}
            type="number"
            inputProps={{ step: "0.0001" }}
          />
          <TextField
            label="Kinh độ (lng)"
            value={newLng}
            onChange={(e) => setNewLng(e.target.value)}
            sx={{ input: { color: colors.grey[100] }, label: { color: colors.grey[300] } }}
            type="number"
            inputProps={{ step: "0.0001" }}
          />
          <Button variant="contained" color="success" onClick={handleAddLight}>
            Thêm bóng đèn
          </Button>
        </Box>
        {error && <Alert severity="error" sx={{ mt: "10px" }}>{error}</Alert>}
      </Box>
      <Box
        display="flex"
        flexDirection="column"
        gap="10px"
        sx={{ maxHeight: "70vh", overflowY: "auto", padding: "10px", backgroundColor: colors.primary[400], borderRadius: "8px" }}
      >
        {Object.keys(lightStates).map((lightId) => (
          <Box
            key={lightId}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px",
              backgroundColor: colors.grey[900],
              borderRadius: "12px",
            }}
          >
            <Box display="flex" alignItems="center" gap="10px">
              {lightStates[lightId].isOn ? (
                <LightbulbIcon sx={{ color: colors.greenAccent[500], fontSize: "24px" }} />
              ) : (
                <LightbulbOutlinedIcon sx={{ color: colors.grey[500], fontSize: "24px" }} />
              )}
              <Box>
                <Typography color={colors.grey[100]} variant="h6">
                  {lightStates[lightId].name || `Đèn ${lightId.slice(-4)}`}
                </Typography>
                <Typography color={lightStates[lightId].isOn ? colors.greenAccent[500] : colors.redAccent[500]} variant="body2">
                  {lightStates[lightId].isOn ? "Bật" : "Tắt"}
                </Typography>
                <Typography variant="body2" color={colors.grey[300]}>
                  Vị trí: ({lightStates[lightId].lat?.toFixed(4) || "N/A"}, {lightStates[lightId].lng?.toFixed(4) || "N/A"})
                </Typography>
                <Typography variant="body2" color={colors.grey[300]}>
                  Cảm biến dòng: {lightStates[lightId].currentSensor || 0} mA
                </Typography>
                <Typography variant="body2" color={colors.grey[300]}>
                  Cảm biến ánh sáng: {lightStates[lightId].lightSensor || 0} lux
                </Typography>
              </Box>
            </Box>
            <Box sx={{ width: "150px", ml: "20px" }}>
              <Slider
                value={localBrightness[lightId] ?? lightStates[lightId].brightness}
                onChange={(e, newValue) => handleBrightnessChange(lightId, newValue)}
                onChangeCommitted={(e, newValue) => handleBrightnessChangeCommitted(lightId, newValue)}
                min={0}
                max={100}
                step={1}
                valueLabelDisplay="auto"
                disabled={!lightStates[lightId].isOn}
                sx={{
                  color: colors.greenAccent[500],
                  "& .MuiSlider-thumb": { backgroundColor: colors.greenAccent[500] },
                  "& .MuiSlider-track": { backgroundColor: colors.greenAccent[500] },
                  "& .MuiSlider-rail": { backgroundColor: colors.grey[700] },
                  "& .MuiSlider-thumb.Mui-disabled": { backgroundColor: colors.grey[600] },
                  "& .MuiSlider-track.Mui-disabled": { backgroundColor: colors.grey[700] },
                }}
              />
              <Typography color={colors.grey[100]} variant="body2" textAlign="center">
                Độ sáng: {localBrightness[lightId] ?? lightStates[lightId].brightness}%
              </Typography>
            </Box>
            <Box>
              <Button
                variant="contained"
                sx={{
                  backgroundColor: lightStates[lightId].isOn ? colors.redAccent[500] : colors.greenAccent[500],
                  "&:hover": { backgroundColor: lightStates[lightId].isOn ? colors.redAccent[600] : colors.greenAccent[600] },
                }}
                onClick={() => handleToggleLight(lightId)}
              >
                {lightStates[lightId].isOn ? "Tắt" : "Bật"}
              </Button>
              <Button
                variant="contained"
                color="error"
                sx={{ ml: "10px" }}
                onClick={() => handleDeleteLight(lightId)}
              >
                Xóa
              </Button>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

export default LightControl;