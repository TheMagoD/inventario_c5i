import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface DashboardCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  actionText?: string;
  onClick?: () => void;
  disabled?: boolean;
}

export const DashboardCard: React.FC<DashboardCardProps> = ({
  title,
  description,
  icon: Icon,
  actionText,
  onClick,
  disabled = false,
}) => {
  if (disabled) {
    return (
      <div className="bg-slate-50/60 p-6 rounded-2xl border border-slate-200/60 opacity-60 flex flex-col justify-between select-none">
        <div>
          <div className="w-12 h-12 bg-slate-200 rounded-2xl flex items-center justify-center text-slate-400 mb-4">
            <Icon className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-400">{title}</h3>
          <p className="text-slate-400 text-xs mt-2 leading-relaxed">
            {description}
          </p>
        </div>
        {actionText && (
          <div className="mt-4 text-xs font-semibold text-slate-400">
            {actionText}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className="group bg-white p-6 rounded-2xl border border-rose-100 shadow-md hover:shadow-xl hover:border-[#C2005A]/40 transition-all duration-300 cursor-pointer flex flex-col justify-between"
    >
      <div>
        <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center text-[#C2005A] group-hover:bg-[#C2005A] group-hover:text-white transition-colors duration-300 mb-4">
          <Icon className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 group-hover:text-[#C2005A] transition-colors">
          {title}
        </h3>
        <p className="text-slate-500 text-xs mt-2 leading-relaxed">
          {description}
        </p>
      </div>
      {actionText && (
        <div className="mt-4 text-xs font-bold text-[#C2005A] flex items-center gap-1">
          {actionText} &rarr;
        </div>
      )}
    </div>
  );
};