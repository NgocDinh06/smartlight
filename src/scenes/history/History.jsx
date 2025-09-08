import { useState, useEffect } from "react";
import { Box, Typography, useTheme, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Button, Alert } from "@mui/material";
import { tokens } from "../../theme";
import Header from "../../components/Header";
import { useLightState } from "../../hooks/useLightState";
import { formatDate } from "@fullcalendar/react";

const History = () => {
  const theme = useTheme();
  const colors = tokens(theme.palette.mode);
  const { lightHistory, setLightHistory } = useLightState();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [storageError, setStorageError] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem("lightHistory");
      if (!savedHistory || savedHistory.trim() === "") {
        setStorageError("Không tìm thấy lịch sử trong bộ nhớ. Dữ liệu có thể đã bị xóa.");
      } else {
        try {
          JSON.parse(savedHistory);
          setStorageError("");
        } catch (e) {
          setStorageError("Lỗi khi đọc lịch sử từ bộ nhớ: Dữ liệu không hợp lệ.");
        }
      }
    } catch (e) {
      setStorageError("Không thể truy cập bộ nhớ trình duyệt. Vui lòng kiểm tra cài đặt trình duyệt.");
    }
  }, []);

  const handleClearHistory = () => {
    if (!window.confirm("Bạn có chắc muốn xóa toàn bộ lịch sử hoạt động?")) return;
    try {
      setLightHistory([]);
      localStorage.setItem("lightHistory", JSON.stringify([]));
      setStorageError("");
    } catch (e) {
      setStorageError("Lỗi khi xóa lịch sử: Không thể ghi vào bộ nhớ trình duyệt.");
      console.error("Error clearing lightHistory:", e);
    }
  };

  return (
    <Box m="20px">
      <Header title="Lịch sử hoạt động" subtitle="Xem lịch sử bật/tắt và điều chỉnh bóng đèn" />
      <Typography variant="body2" color={colors.grey[300]} sx={{ mb: "20px", textAlign: "center" }}>
        Thời gian hiện tại: {formatDate(currentTime, {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })} (+07)
      </Typography>

      <Box sx={{ backgroundColor: colors.primary[400], borderRadius: "8px", padding: "20px" }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb="20px">
          <Typography variant="h5" fontWeight="600" color={colors.grey[100]}>
            Danh sách lịch sử hoạt động
          </Typography>
          {lightHistory.length > 0 && (
            <Button variant="contained" color="error" onClick={handleClearHistory} sx={{ fontWeight: "bold" }}>
              Xóa lịch sử
            </Button>
          )}
        </Box>

        {storageError && <Alert severity="error" sx={{ mb: "20px" }}>{storageError}</Alert>}

        {lightHistory.length === 0 && !storageError ? (
          <Typography color={colors.grey[300]} textAlign="center">
            Không có lịch sử hoạt động nào được ghi nhận.
          </Typography>
        ) : (
          <TableContainer component={Paper} sx={{ backgroundColor: colors.primary[400] }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: colors.grey[100], fontWeight: "bold" }}>ID Bóng đèn</TableCell>
                  <TableCell sx={{ color: colors.grey[100], fontWeight: "bold" }}>Hành động</TableCell>
                  <TableCell sx={{ color: colors.grey[100], fontWeight: "bold" }}>Thời gian bắt đầu</TableCell>
                  <TableCell sx={{ color: colors.grey[100], fontWeight: "bold" }}>Thời gian kết thúc</TableCell>
                  <TableCell sx={{ color: colors.grey[100], fontWeight: "bold" }}>Thời lượng (phút)</TableCell>
                  <TableCell sx={{ color: colors.grey[100], fontWeight: "bold" }}>Thời điểm</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {lightHistory.map((event, index) => (
                  <TableRow key={index}>
                    <TableCell sx={{ color: colors.grey[100] }}>{event.lightId}</TableCell>
                    <TableCell sx={{ color: colors.grey[100] }}>
                      {event.action === "on" ? "Bật" : 
                       event.action === "off" ? "Tắt" : 
                       event.action === "added" ? "Thêm" : 
                       event.action === "deleted" ? "Xóa" : 
                       event.action}
                    </TableCell>
                    <TableCell sx={{ color: colors.grey[100] }}>
                      {formatDate(event.start, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: false,
                      })}
                    </TableCell>
                    <TableCell sx={{ color: colors.grey[100] }}>
                      {event.end ? formatDate(event.end, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: false,
                      }) : "N/A"}
                    </TableCell>
                    <TableCell sx={{ color: colors.grey[100] }}>{event.duration || 0}</TableCell>
                    <TableCell sx={{ color: colors.grey[100] }}>
                      {formatDate(event.timestamp, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: false,
                      })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>
    </Box>
  );
};

export default History;