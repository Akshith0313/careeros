import { Outlet } from "react-router-dom";
import { StudentProvider } from "./store";

export default function WorkspaceProvider() {
  return (
    <StudentProvider>
      <Outlet />
    </StudentProvider>
  );
}
