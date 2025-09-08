import { useState, useEffect } from "react";
import { Box, Typography, Button, TextField, Dialog, DialogTitle, DialogContent, DialogActions } from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { tokens } from "../../theme";
import Header from "../../components/Header";
import { useTheme } from "@mui/material/styles";

const Contacts = () => {
  const theme = useTheme();
  const colors = tokens(theme.palette.mode);
  const [contacts, setContacts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [openDetailDialog, setOpenDetailDialog] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);
  const [note, setNote] = useState("");

  // Lấy dữ liệu từ localStorage (từ "users" của Team)
  useEffect(() => {
    const users = JSON.parse(localStorage.getItem("users") || "[]");
    // Thêm trường note nếu chưa có (lấy từ localStorage hoặc để trống)
    const contactsWithNotes = users.map((user) => ({
      ...user,
      note: user.note || "", // Ghi chú có thể được cập nhật sau
    }));
    setContacts(contactsWithNotes);
  }, []);

  // Kiểm tra vai trò của user hiện tại
  const currentUser = JSON.parse(localStorage.getItem("currentUser") || "{}");
  const isAdmin = currentUser?.access === "admin";

  // Lọc danh sách theo từ khóa tìm kiếm
  const filteredContacts = contacts.filter((contact) =>
    contact.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.contact.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Xử lý xem chi tiết và cập nhật ghi chú
  const handleViewDetail = (id) => {
    const contact = contacts.find((c) => c.id === id);
    setSelectedContact(contact);
    setNote(contact.note || "");
    setOpenDetailDialog(true);
  };

  const handleSaveNote = () => {
    if (!isAdmin) {
      alert("Chỉ admin mới có quyền chỉnh sửa ghi chú!");
      return;
    }
    const updatedContacts = contacts.map((contact) =>
      contact.id === selectedContact.id ? { ...contact, note } : contact
    );
    localStorage.setItem("users", JSON.stringify(updatedContacts)); // Cập nhật lại users
    setContacts(updatedContacts);
    setOpenDetailDialog(false);
    alert("Ghi chú đã được cập nhật thành công!");
  };

  const columns = [
    {
      field: "name",
      headerName: "Tên",
      flex: 1,
      renderCell: ({ row }) => `${row.firstName || ""} ${row.lastName || ""}`,
    },
    { field: "email", headerName: "Email", flex: 1 },
    { field: "contact", headerName: "Số điện thoại", flex: 1 },
    { field: "address1", headerName: "Địa chỉ", flex: 1 },
    { field: "note", headerName: "Ghi chú", flex: 1 },
    {
      field: "actions",
      headerName: "Hành động",
      flex: 1,
      renderCell: ({ row }) => (
        <Button
          variant="contained"
          color="primary"
          onClick={() => handleViewDetail(row.id)}
          sx={{ padding: "6px 12px" }}
        >
          Xem chi tiết
        </Button>
      ),
    },
  ];

  return (
    <Box m="20px">
      <Header title="DANH BẠ" subtitle="Quản lý danh bạ từ đội ngũ" />
      <Box display="flex" justifyContent="space-between" mb="20px">
        <TextField
          label="Tìm kiếm..."
          variant="outlined"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{ width: "300px" }}
        />
      </Box>
      <Box
        height="75vh"
        sx={{
          "& .MuiDataGrid-root": { border: "none" },
          "& .MuiDataGrid-cell": { borderBottom: "none" },
          "& .MuiDataGrid-columnHeaders": {
            backgroundColor: colors.blueAccent[700],
            borderBottom: "none",
          },
          "& .MuiDataGrid-virtualScroller": {
            backgroundColor: colors.primary[400],
          },
          "& .MuiDataGrid-footerContainer": {
            borderTop: "none",
            backgroundColor: colors.blueAccent[700],
          },
        }}
      >
        <DataGrid rows={filteredContacts} columns={columns} getRowId={(row) => row.id} />
      </Box>

      <Dialog open={openDetailDialog} onClose={() => setOpenDetailDialog(false)}>
        <DialogTitle>Chi tiết liên hệ</DialogTitle>
        <DialogContent>
          {selectedContact && (
            <>
              <Typography><strong>Tên:</strong> {selectedContact.firstName} {selectedContact.lastName}</Typography>
              <Typography><strong>Email:</strong> {selectedContact.email}</Typography>
              <Typography><strong>Số điện thoại:</strong> {selectedContact.contact}</Typography>
              <Typography><strong>Địa chỉ:</strong> {selectedContact.address1}</Typography>
              <TextField
                fullWidth
                label="Ghi chú"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                multiline
                rows={4}
                sx={{ mt: 2 }}
                disabled={!isAdmin}
              />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDetailDialog(false)}>Đóng</Button>
          {isAdmin && <Button onClick={handleSaveNote} variant="contained">Lưu ghi chú</Button>}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Contacts;