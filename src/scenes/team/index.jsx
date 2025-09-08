import { useState, useEffect } from "react";
import { Box, Typography, useTheme, Button, Alert, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Select, MenuItem } from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { tokens } from "../../theme";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";
import Header from "../../components/Header";
import * as yup from "yup";
import { Formik } from "formik";

const Team = () => {
  const theme = useTheme();
  const colors = tokens(theme.palette.mode);
  const [teamData, setTeamData] = useState([]);
  const [selectionModel, setSelectionModel] = useState([]);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Lấy dữ liệu từ localStorage khi component mount
  useEffect(() => {
    const users = JSON.parse(localStorage.getItem("users") || "[]");
    console.log("Dữ liệu người dùng từ localStorage:", users); // Debug
    setTeamData(users);
  }, []);

  // Kiểm tra vai trò của user hiện tại
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));
  console.log("Người dùng hiện tại:", currentUser); // Debug
  const isAdmin = currentUser?.access === "admin";

  // Xóa user được chọn
  const handleDelete = () => {
    if (!isAdmin) {
      alert("Chỉ admin mới có quyền xóa người dùng!");
      return;
    }
    if (selectionModel.length > 0) {
      const selectedUsers = teamData.filter((user) => selectionModel.includes(user.id));
      const hasAdmin = selectedUsers.some((user) => user.access === "admin");

      if (hasAdmin) {
        alert("Bạn không thể xóa tài khoản admin!");
        return;
      }

      if (window.confirm("Bạn có chắc muốn xóa những người dùng đã chọn?")) {
        const updatedUsers = teamData.filter((user) => !selectionModel.includes(user.id));
        console.log("ID đã chọn để xóa:", selectionModel); // Debug
        console.log("Dữ liệu sau khi cập nhật:", updatedUsers); // Debug
        localStorage.setItem("users", JSON.stringify(updatedUsers));
        setTeamData(updatedUsers);
        setSelectionModel([]);
        alert("Người dùng đã được xóa thành công!");
      }
    } else {
      alert("Vui lòng chọn ít nhất một người dùng để xóa bằng cách tích vào checkbox!");
    }
  };

  // Mở form sửa khi chọn một người dùng
  const handleEdit = () => {
    if (!isAdmin) {
      alert("Chỉ admin mới có quyền sửa người dùng!");
      return;
    }
    if (selectionModel.length !== 1) {
      alert("Vui lòng chọn đúng một người dùng để sửa!");
      return;
    }
    const userToEdit = teamData.find((user) => user.id === selectionModel[0]);
    setSelectedUser(userToEdit);
    setOpenEditDialog(true);
  };

  // Xử lý submit form sửa
  const handleEditSubmit = (values, { resetForm }) => {
    const existingUsers = JSON.parse(localStorage.getItem("users") || "[]");
    const usernameExists = existingUsers.some((user) => user.username === values.username && user.id !== values.id);

    if (usernameExists) {
      alert("Tên tài khoản đã tồn tại! Vui lòng sử dụng tên khác.");
      return;
    }

    // Kiểm tra email và số điện thoại không trùng với bất kỳ giá trị nào đã tồn tại (ngoại trừ chính người dùng đang sửa)
    const emailExists = existingUsers.some((user) => user.email === values.email && user.id !== values.id);
    const contactExists = existingUsers.some((user) => user.contact === values.contact && user.id !== values.id);

    if (emailExists) {
      alert("Email đã tồn tại! Vui lòng sử dụng email khác.");
      return;
    }
    if (contactExists) {
      alert("Số điện thoại đã tồn tại! Vui lòng sử dụng số khác.");
      return;
    }

    const updatedUsers = teamData.map((user) =>
      user.id === values.id ? { ...user, ...values } : user
    );
    localStorage.setItem("users", JSON.stringify(updatedUsers));
    setTeamData(updatedUsers);

    // Nếu sửa chính currentUser
    if (values.id === currentUser.id) {
      localStorage.setItem("currentUser", JSON.stringify(values));
      alert("Bạn đã thay đổi vai trò của chính mình. Trang sẽ tải lại để cập nhật.");
      window.location.reload(); // Reload trang để cập nhật trạng thái
    }

    setOpenEditDialog(false);
    setSelectedUser(null);
    setSelectionModel([]);
    alert("Người dùng đã được cập nhật thành công!");
  };

  const columns = [
    {
      field: "name",
      headerName: "Name",
      flex: 1,
      cellClassName: "name-column--cell",
      renderCell: ({ row }) => `${row.firstName || ""} ${row.lastName || ""}`,
    },
    {
      field: "username",
      headerName: "Username",
      flex: 1,
    },
    {
      field: "phone",
      headerName: "Phone Number",
      flex: 1,
      valueGetter: (params) => params.row.contact || "",
    },
    {
      field: "email",
      headerName: "Email",
      flex: 1,
      valueGetter: (params) => params.row.email || "",
    },
    {
      field: "accessLevel",
      headerName: "Access Level",
      flex: 1,
      renderCell: ({ row }) => {
        const access = row.access || "unknown";
        console.log("Access cho user", row.id, ":", access); // Debug
        return (
          <Box
            width="60%"
            m="0 auto"
            p="5px"
            display="flex"
            justifyContent="center"
            backgroundColor={
              access === "admin"
                ? colors.greenAccent[600]
                : access === "user"
                ? colors.greenAccent[700]
                : colors.grey[500]
            }
            borderRadius="4px"
          >
            {access === "admin" && <AdminPanelSettingsOutlinedIcon />}
            {access === "user" && <LockOpenOutlinedIcon />}
            <Typography color={colors.grey[100]} sx={{ ml: "5px" }}>
              {access}
            </Typography>
          </Box>
        );
      },
    },
  ];

  return (
    <Box m="20px">
      <Header title="TEAM" subtitle="Managing the Team Members" />
      {isAdmin ? (
        <Box>
          {selectionModel.length === 0 && (
            <Alert severity="info" sx={{ mb: "10px" }}>
              Vui lòng tích vào checkbox bên trái để chọn người dùng trước khi xóa hoặc sửa.
            </Alert>
          )}
          <Box display="flex" justifyContent="flex-end" mb="20px" gap="10px">
            <Button
              variant="contained"
              color="error"
              onClick={handleDelete}
              disabled={selectionModel.length === 0}
              sx={{
                padding: "12px 24px",
                fontSize: "1.1rem",
                backgroundColor: "#d32f2f",
                "&:hover": { backgroundColor: "#b71c1c" },
                "&:disabled": { backgroundColor: "#f44336", opacity: 0.5 },
              }}
            >
              Xóa
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={handleEdit}
              disabled={selectionModel.length !== 1}
              sx={{
                padding: "12px 24px",
                fontSize: "1.1rem",
                backgroundColor: "#4404abff",
                "&:hover": { backgroundColor: "#4404abff" },
                "&:disabled": { backgroundColor: "#4404abff", opacity: 0.5 },
              }}
            >
              Sửa
            </Button>
          </Box>
        </Box>
      ) : (
        <Alert severity="warning" sx={{ mb: "20px" }}>
          Bạn không có quyền admin để xóa hoặc sửa người dùng. Vui lòng đăng nhập với tài khoản admin!
        </Alert>
      )}
      <Box
        m="40px 0 0 0"
        height="75vh"
        sx={{
          "& .MuiDataGrid-root": { border: "none" },
          "& .MuiDataGrid-cell": { borderBottom: "none" },
          "& .name-column--cell": { color: colors.greenAccent[300] },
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
          "& .MuiCheckbox-root": { color: `${colors.greenAccent[200]} !important` },
        }}
      >
        <DataGrid
          checkboxSelection
          rows={teamData}
          columns={columns}
          selectionModel={selectionModel}
          onSelectionModelChange={(newSelection) => {
            console.log("ID đã chọn:", newSelection); // Debug
            setSelectionModel(newSelection);
          }}
          getRowId={(row) => row.id}
        />
      </Box>

      {/* Dialog để sửa người dùng */}
      <Dialog open={openEditDialog} onClose={() => setOpenEditDialog(false)}>
        <DialogTitle>Sửa Thông Tin Người Dùng</DialogTitle>
        <DialogContent>
          <Formik
            initialValues={selectedUser || initialValues}
            validationSchema={editSchema}
            onSubmit={handleEditSubmit}
          >
            {({
              values,
              errors,
              touched,
              handleBlur,
              handleChange,
              handleSubmit,
            }) => (
              <form onSubmit={handleSubmit}>
                <Box display="grid" gap="20px" sx={{ mt: 2 }}>
                  <TextField
                    fullWidth
                    variant="outlined"
                    label="Họ"
                    onBlur={handleBlur}
                    onChange={handleChange}
                    value={values.firstName}
                    name="firstName"
                    error={!!touched.firstName && !!errors.firstName}
                    helperText={touched.firstName && errors.firstName}
                  />
                  <TextField
                    fullWidth
                    variant="outlined"
                    label="Tên"
                    onBlur={handleBlur}
                    onChange={handleChange}
                    value={values.lastName}
                    name="lastName"
                    error={!!touched.lastName && !!errors.lastName}
                    helperText={touched.lastName && errors.lastName}
                  />
                  <TextField
                    fullWidth
                    variant="outlined"
                    label="Email"
                    onBlur={handleBlur}
                    onChange={handleChange}
                    value={values.email}
                    name="email"
                    error={!!touched.email && !!errors.email}
                    helperText={touched.email && errors.email}
                  />
                  <TextField
                    fullWidth
                    variant="outlined"
                    label="Số điện thoại"
                    onBlur={handleBlur}
                    onChange={handleChange}
                    value={values.contact}
                    name="contact"
                    error={!!touched.contact && !!errors.contact}
                    helperText={touched.contact && errors.contact}
                  />
                  <TextField
                    fullWidth
                    variant="outlined"
                    label="Địa chỉ"
                    onBlur={handleBlur}
                    onChange={handleChange}
                    value={values.address1}
                    name="address1"
                    error={!!touched.address1 && !!errors.address1}
                    helperText={touched.address1 && errors.address1}
                  />
                  <TextField
                    fullWidth
                    variant="outlined"
                    label="Tên tài khoản"
                    onBlur={handleBlur}
                    onChange={handleChange}
                    value={values.username}
                    name="username"
                    error={!!touched.username && !!errors.username}
                    helperText={touched.username && errors.username}
                  />
                  <TextField
                    fullWidth
                    variant="outlined"
                    label="Mật khẩu"
                    type="password"
                    onBlur={handleBlur}
                    onChange={handleChange}
                    value={values.password}
                    name="password"
                    error={!!touched.password && !!errors.password}
                    helperText={touched.password && errors.password}
                  />
                  <Select
                    fullWidth
                    variant="outlined"
                    label="Vai trò"
                    value={values.access}
                    name="access"
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={!!touched.access && !!errors.access}
                  >
                    <MenuItem value="admin">Admin</MenuItem>
                    <MenuItem value="user">User</MenuItem>
                  </Select>
                </Box>
                <DialogActions>
                  <Button onClick={() => setOpenEditDialog(false)} color="secondary">
                    Hủy
                  </Button>
                  <Button type="submit" color="primary" variant="contained">
                    Lưu
                  </Button>
                </DialogActions>
              </form>
            )}
          </Formik>
        </DialogContent>
      </Dialog>
    </Box>
  );
};

// Schema và initial values cho form sửa
const phoneRegExp = /^(0[1-9][0-9]{8,9})$/; // Định dạng số điện thoại Việt Nam

const editSchema = yup.object().shape({
  firstName: yup
    .string()
    .trim()
    .required("Vui lòng nhập họ")
    .min(2, "Họ phải có ít nhất 2 ký tự")
    .max(50, "Họ không được vượt quá 50 ký tự")
    .matches(/^[a-zA-ZÀ-ỹ\s]+$/, "Họ chỉ được chứa chữ cái và khoảng trắng"),
  lastName: yup
    .string()
    .trim()
    .required("Vui lòng nhập tên")
    .min(2, "Tên phải có ít nhất 2 ký tự")
    .max(50, "Tên không được vượt quá 50 ký tự")
    .matches(/^[a-zA-ZÀ-ỹ\s]+$/, "Tên chỉ được chứa chữ cái và khoảng trắng"),
  email: yup
    .string()
    .trim()
    .email("Email không hợp lệ")
    .required("Vui lòng nhập email")
    .max(100, "Email không được vượt quá 100 ký tự"),
  contact: yup
    .string()
    .trim()
    .matches(phoneRegExp, "Số điện thoại không hợp lệ (phải là 10-11 số, bắt đầu bằng 0)")
    .required("Vui lòng nhập số điện thoại"),
  address1: yup
    .string()
    .trim()
    .required("Vui lòng nhập địa chỉ")
    .min(5, "Địa chỉ phải có ít nhất 5 ký tự")
    .max(200, "Địa chỉ không được vượt quá 200 ký tự"),
  username: yup
    .string()
    .trim()
    .required("Vui lòng nhập tên tài khoản")
    .min(4, "Tên tài khoản phải có ít nhất 4 ký tự")
    .max(30, "Tên tài khoản không được vượt quá 30 ký tự")
    .matches(/^[a-zA-Z0-9_]+$/, "Tên tài khoản chỉ được chứa chữ cái, số và dấu gạch dưới"),
  password: yup
    .string()
    .trim()
    .required("Vui lòng nhập mật khẩu")
    .min(6, "Mật khẩu phải có ít nhất 6 ký tự")
    .max(50, "Mật khẩu không được vượt quá 50 ký tự")
    .matches(
      /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*?&]+$/,
      "Mật khẩu phải chứa ít nhất một chữ cái và một số"
    ),
  access: yup
    .string()
    .required("Vui lòng chọn vai trò")
    .oneOf(["admin", "user"], "Vai trò không hợp lệ"),
});

const initialValues = {
  id: "",
  firstName: "",
  lastName: "",
  email: "",
  contact: "",
  address1: "",
  username: "",
  password: "",
  access: "user",
};

export default Team;