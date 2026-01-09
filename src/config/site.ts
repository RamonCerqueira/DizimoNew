export type SiteConfig = {
  year: number
  title: string
  subtitle: string
  parishName: string
  address: {
    line1: string
    line2: string
  }
  phone: string
  email: string
}

export const siteConfig: SiteConfig = {
  year: 2026,
  title: 'Pastoral do Dízimo',
  subtitle: 'Igreja Católica Nossa Senhora da Piedade',
  parishName: 'Igreja Católica Nossa Senhora da Piedade',
  address: {
    line1: 'Rua da Igreja, 123',
    line2: 'Cidade, Estado',
  },
  phone: '(11) 9999-9999',
  email: 'contato@pastoral.com',
}

