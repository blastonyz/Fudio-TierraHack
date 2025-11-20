import { useLocation } from "wouter";

interface BottomNavigationProps {
  currentPage?: string;
}

export default function BottomNavigation({ currentPage }: BottomNavigationProps = {}) {
  const [location, setLocation] = useLocation();
  
  // Auto-detect current page from URL if not provided
  const getCurrentPage = () => {
    if (currentPage) return currentPage;
    if (location === "/" || location === "/chat") return "chat";
    if (location.startsWith("/collections")) return "collections";
    if (location.startsWith("/shopping-list")) return "shopping-list";
    if (location.startsWith("/challenges")) return "challenges";
    if (location.startsWith("/profile")) return "profile";
    return "chat";
  };

  const activePage = getCurrentPage();

  const navItems = [
    {
      id: "chat",
      label: "Fudio",
      icon: "fas fa-comment-dots",
      path: "/",
    },
    {
      id: "collections",
      label: "Colecciones",
      icon: "fas fa-folder-open",
      path: "/collections",
    },
    {
      id: "challenges",
      label: "Desafíos",
      icon: "fas fa-trophy",
      path: "/challenges",
    },
    {
      id: "shopping-list",
      label: "Lista",
      icon: "fas fa-shopping-cart",
      path: "/shopping-list",
    },
    {
      id: "profile",
      label: "Perfil",
      icon: "fas fa-user",
      path: "/profile",
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm border-t border-border/30 z-50">
      <div className="max-w-md mx-auto px-1 py-0.5">
        <div className="flex items-center justify-around">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setLocation(item.path)}
              className={`relative flex flex-col items-center space-y-0.5 transition-all duration-200 p-1 rounded ${
                activePage === item.id
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`nav-${item.id}`}
            >
              {/* Active indicator - muy sutil */}
              {activePage === item.id && (
                <div className="absolute -top-0.5 w-4 h-0.5 bg-primary rounded-full"></div>
              )}
              
              <div className={`w-4 h-4 flex items-center justify-center transition-all duration-200`}>
                <i className={`${item.icon} text-xs`}></i>
              </div>
              
              <span className={`text-[10px] leading-none transition-all duration-200 ${
                activePage === item.id ? "text-primary font-medium" : "font-normal"
              }`}>
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
