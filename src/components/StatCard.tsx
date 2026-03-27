import { LucideIcon } from "lucide-react";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  unit?: string;
}

const StatCard = ({ icon: Icon, label, value, unit }: StatCardProps) => (
  <div className="bg-card rounded-2xl p-4 shadow-sm border border-border">
    <div className="flex items-center gap-2 mb-2">
      <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
        <Icon className="w-4 h-4 text-accent-foreground" />
      </div>
      <span className="text-xs text-muted-foreground font-medium">{label}</span>
    </div>
    <p className="text-2xl font-extrabold text-foreground">
      {value}
      {unit && <span className="text-sm font-medium text-muted-foreground ml-1">{unit}</span>}
    </p>
  </div>
);

export default StatCard;
