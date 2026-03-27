import { LucideIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface QuickActionProps {
  icon: LucideIcon;
  label: string;
  description: string;
  path: string;
  variant?: "green" | "yellow" | "accent";
}

const variantStyles = {
  green: "gradient-hero text-primary-foreground",
  yellow: "gradient-gold text-foreground",
  accent: "bg-accent text-accent-foreground",
};

const QuickAction = ({ icon: Icon, label, description, path, variant = "green" }: QuickActionProps) => {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate(path)}
      className={`flex items-center gap-4 p-4 rounded-2xl w-full text-left transition-all hover:scale-[1.02] active:scale-[0.98] shadow-sm ${variantStyles[variant]}`}
    >
      <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="font-bold text-sm">{label}</p>
        <p className="text-xs opacity-80">{description}</p>
      </div>
    </button>
  );
};

export default QuickAction;
