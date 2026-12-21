import React from 'react';
import { CheckCircle2, Clock, AlertCircle, XCircle, Loader2 } from 'lucide-react';

interface StatusTextProps {
  status: string;
}

export function StatusText({ status }: StatusTextProps) {
  switch (status) {
    case 'Nouvelle':
    case 'En attente':
    case 'en_attente':
    case 'Nouveau':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{status === 'en_attente' ? 'En attente de validation' : status}</span>
        </span>
      );
    case 'En étude':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#123447] whitespace-nowrap">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#159A91]" />
          <span>{status}</span>
        </span>
      );
    case 'Acceptée':
    case 'Confirmé':
    case 'valide':
    case 'actif':
    case 'Traité':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#117A73] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#159A91]" />
          <span>
            {status === 'valide' ? 'Validé' : status === 'actif' ? 'Actif' : status}
          </span>
        </span>
      );
    case 'En cours':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#123447] whitespace-nowrap">
          <Loader2 className="w-3.5 h-3.5 shrink-0 text-[#159A91]" />
          <span>{status}</span>
        </span>
      );
    case 'Terminée':
    case 'Terminé':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#159A91]" />
          <span>{status}</span>
        </span>
      );
    case 'Annulée':
    case 'Annulé':
    case 'desactive':
    case 'suspendu':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          <span>
            {status === 'desactive'
              ? 'Désactivé'
              : status === 'suspendu'
                ? 'Suspendu'
                : status}
          </span>
        </span>
      );
    default:
      return (
        <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
          {status}
        </span>
      );
  }
}
