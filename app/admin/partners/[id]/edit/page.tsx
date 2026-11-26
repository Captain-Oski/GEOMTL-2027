import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getPartnerById } from '@/lib/data/partners'
import { PartnerForm } from '@/components/admin/partners/PartnerForm'
import { PartnerTypeBadge, PartnerStatusBadge } from '@/components/admin/partners/PartnerStatusBadge'
import { peutEditer, sessionCourante } from '@/lib/auth/droits'

export const metadata = {
  title: 'Modifier un partenaire - Admin GÉOMTL',
}

export default async function EditPartnerPage(
  props: {
    params: Promise<{ id: string }>
  }
) {
  const params = await props.params;
  const [partner, { role }] = await Promise.all([getPartnerById(params.id), sessionCourante()])
  if (!partner) notFound()

  return (
    <div className="p-6 lg:p-8">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/organisations?onglet=organisations" className="text-gray-500 hover:text-white text-sm transition-colors">
          ← Partenaires et exposants
        </Link>
        <span className="text-gray-700">/</span>
        <span className="text-white text-sm font-medium truncate">{partner.company_name}</span>
      </div>

      <div className="flex flex-wrap items-start gap-3 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">{partner.company_name}</h1>
          <p className="text-gray-500 text-sm mt-0.5">GÉOMTL {partner.year}</p>
        </div>
        <div className="flex gap-2 mt-1">
          <PartnerTypeBadge type={partner.partner_type} />
          <PartnerStatusBadge status={partner.status} />
        </div>
      </div>

      <PartnerForm partner={partner} peutModifier={peutEditer(role)} />
    </div>
  )
}
