// Massa de dados inicial. IDs fixos para que o front/testes possam referenciá-los.
// Todas as senhas do seed são "123456".
import { randomUUID } from 'node:crypto';

export const IDS = {
  adm: 'ad000000-0000-4000-8000-000000000001',
  artesaoMaria: 'a0000000-0000-4000-8000-000000000001',
  artesaoRenda: 'a0000000-0000-4000-8000-000000000002',
  consumidor: 'c0000000-0000-4000-8000-000000000001',
};

const pid = (n) => `b0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const foto = (slug) => `https://picsum.photos/seed/${slug}/800/600`;

const PRODUTOS = [
  [1, 'Caneca artesanal', 'Caneca de cerâmica feita à mão.', 45.9, 10, 'Cerâmica e Barro', 'Feita no torno, queimada a lenha.', 'caneca', 'maria'],
  [2, 'Vaso pequeno', 'Vaso decorativo esmaltado.', 89.0, 5, 'Cerâmica e Barro', 'Modelado à mão, esmalte natural.', 'vaso', 'maria'],
  [3, 'Moringa de barro', 'Moringa em barro cozido que mantém a água fresca.', 65.0, 25, 'Cerâmica e Barro', 'Tradição ceramista de Tracunhaém.', 'moringa', 'maria'],
  [4, 'Boneco de barro Vitalino', 'Escultura inspirada em Mestre Vitalino, do Alto do Moura.', 120.0, 14, 'Cerâmica e Barro', 'Modelado à mão em Caruaru.', 'vitalino', 'maria'],
  [5, 'Toalha de renda renascença', 'Toalha de mesa em renda renascença feita com agulha fina.', 210.0, 6, 'Renda Renascença', 'Cada toalha leva semanas para ficar pronta.', 'toalha', 'renda'],
  [6, 'Blusa de renda', 'Blusa leve em linha de algodão.', 160.0, 8, 'Renda Renascença', 'Técnica passada de mãe para filha.', 'blusa', 'renda'],
  [7, 'Carranca entalhada', 'Carranca em madeira maciça, inspirada nas barcas do São Francisco.', 340.0, 3, 'Talhas de Madeira', 'Entalhada em umburana.', 'carranca', 'maria'],
  [8, 'Cesto de palha de ouricuri', 'Cesto trançado com fibra nativa do sertão.', 75.5, 20, 'Palha & Fibras', 'Trançado tradicional do sertão.', 'cesto', 'renda'],
  [9, 'Luminária de metal repuxado', 'Luminária cinzelada à mão.', 280.0, 4, 'Metal Trabalhado', 'Metal repuxado e cinzelado.', 'luminaria', 'maria'],
  [10, 'Prato decorativo (esgotado)', 'Prato de parede em cerâmica pintada.', 95.0, 0, 'Cerâmica e Barro', 'Pintura manual.', 'prato', 'maria'],
  [11, 'Chaveiro de palha (inativo)', 'Chaveiro trançado.', 15.0, 50, 'Palha & Fibras', 'Peça pausada pelo artesão.', 'chaveiro', 'renda'],
];

export function seed(db) {
  db.adms.set(IDS.adm, { idAdm: IDS.adm, username: 'Administrador', email: 'adm@manuali.dev', password: '123456' });

  db.artesaos.set(IDS.artesaoMaria, {
    id: IDS.artesaoMaria, username: 'Maria Artesã', email: 'artesao@manuali.dev', password: '123456',
    cep: '12530-000', cpf: '11144477735', bio: 'Ceramista há 20 anos.',
    experiencia: '20 anos de experiência com cerâmica', telefone: '12999999999',
    tecnica: 'Torno e queima a lenha', municipio: 'Cunha', statusCuradoria: 'aprovado',
  });
  db.artesaos.set(IDS.artesaoRenda, {
    id: IDS.artesaoRenda, username: 'Ateliê Renda de Olinda', email: 'renda@manuali.dev', password: '123456',
    cep: '53120-000', cpf: '52998224725', bio: 'Rendeira e tecelã, trabalhando com renda renascença.',
    experiencia: '15 anos de renda renascença', telefone: '81988888888',
    tecnica: 'Renda renascença', municipio: 'Olinda', statusCuradoria: 'aprovado',
  });

  db.usuarios.set(IDS.consumidor, {
    id: IDS.consumidor, username: 'João Consumidor', email: 'consumidor@manuali.dev', password: '123456', cep: '01001-000',
  });

  for (const [n, nome, descricao, preco, estoque, categoria, historia, slug, dono] of PRODUTOS) {
    db.produtos.set(pid(n), {
      id: pid(n), nome, descricao, preco, estoque, categoria, historia,
      ativo: n !== 11,
      fotos: [foto(slug)],
      artesaoId: dono === 'maria' ? IDS.artesaoMaria : IDS.artesaoRenda,
    });
  }
}

export const novoId = () => randomUUID();
