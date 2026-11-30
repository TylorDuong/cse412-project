import { NavLink } from "react-router-dom";
import { CartIcon, ChatIcon, HomeIcon, NutritionIcon, PantryIcon } from "./Icons";

const items = [
  { to: "/", label: "Dashboard", Icon: HomeIcon, end: true },
  { to: "/chat", label: "Chat", Icon: ChatIcon, end: false },
  { to: "/nutrition", label: "Nutrition", Icon: NutritionIcon, end: false },
  { to: "/pantry", label: "Pantry", Icon: PantryIcon, end: false },
  { to: "/list", label: "List", Icon: CartIcon, end: false },
];

export default function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Main">
      {items.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? "active" : "")}>
          <Icon />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
