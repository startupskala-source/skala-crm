import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Iniciando seed...");

  // Clean existing data
  await prisma.notification.deleteMany();
  await prisma.message.deleteMany();
  await prisma.email.deleteMany();
  await prisma.tagOnLead.deleteMany();
  await prisma.tagOnContact.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.note.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.task.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.pipelineStage.deleteMany();
  await prisma.pipeline.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.company.deleteMany();
  await prisma.user.deleteMany();

  // ===== USERS =====
  const password = await bcrypt.hash("123456", 10);

  const admin = await prisma.user.create({
    data: {
      name: "Sidinei",
      email: "admin@crm.com",
      password,
      role: "ADMIN",
      phone: "(11) 99999-8888",
      isActive: true,
    },
  });

  const users = await Promise.all([
    prisma.user.create({
      data: { name: "Ana Silva", email: "ana@crm.com", password, role: "MANAGER", phone: "(11) 98888-7777" },
    }),
    prisma.user.create({
      data: { name: "Carlos Santos", email: "carlos@crm.com", password, role: "USER", phone: "(11) 97777-6666" },
    }),
    prisma.user.create({
      data: { name: "Maria Oliveira", email: "maria@crm.com", password, role: "USER", phone: "(11) 96666-5555" },
    }),
    prisma.user.create({
      data: { name: "Pedro Lima", email: "pedro@crm.com", password, role: "USER", phone: "(11) 95555-4444" },
    }),
  ]);

  console.log("✅ Usuários criados");

  // ===== PIPELINE =====
  const pipeline = await prisma.pipeline.create({
    data: {
      name: "Pipeline Principal",
      description: "Pipeline padrão de vendas",
      isDefault: true,
      stages: {
        create: [
          { name: "Prospecção", color: "#3B82F6", order: 0, probability: 10 },
          { name: "Qualificação", color: "#8B5CF6", order: 1, probability: 30 },
          { name: "Proposta", color: "#F59E0B", order: 2, probability: 50 },
          { name: "Negociação", color: "#10B981", order: 3, probability: 70 },
          { name: "Fechamento", color: "#EF4444", order: 4, probability: 90 },
        ],
      },
    },
  });

  const stages = await prisma.pipelineStage.findMany({
    where: { pipelineId: pipeline.id },
    orderBy: { order: "asc" },
  });

  console.log("✅ Pipeline criado");

  // ===== COMPANIES =====
  const companies = await Promise.all([
    prisma.company.create({
      data: {
        name: "TechCorp Brasil", domain: "techcorp.com.br", industry: "Tecnologia",
        size: "MEDIUM", revenue: 5000000, phone: "(11) 3000-0001", email: "contato@techcorp.com.br",
        website: "https://techcorp.com.br", city: "São Paulo", state: "SP", cnpj: "11.222.333/0001-01",
        userId: admin.id,
      },
    }),
    prisma.company.create({
      data: {
        name: "MegaStore Ltda", domain: "megastore.com.br", industry: "Varejo",
        size: "LARGE", revenue: 15000000, phone: "(11) 3000-0002", email: "contato@megastore.com.br",
        city: "São Paulo", state: "SP", cnpj: "22.333.444/0001-02",
        userId: admin.id,
      },
    }),
    prisma.company.create({
      data: {
        name: "DataFlow Inc", domain: "dataflow.io", industry: "Tecnologia",
        size: "SMALL", revenue: 1200000, phone: "(21) 3000-0003", email: "contato@dataflow.io",
        city: "Rio de Janeiro", state: "RJ", cnpj: "33.444.555/0001-03",
        userId: admin.id,
      },
    }),
    prisma.company.create({
      data: {
        name: "CloudSys SA", domain: "cloudsys.com.br", industry: "Cloud Computing",
        size: "MEDIUM", revenue: 8000000, phone: "(31) 3000-0004", email: "contato@cloudsys.com.br",
        city: "Belo Horizonte", state: "MG", cnpj: "44.555.666/0001-04",
        userId: admin.id,
      },
    }),
    prisma.company.create({
      data: {
        name: "InnovateTech", domain: "innovatetech.com", industry: "Inovação",
        size: "MICRO", revenue: 350000, phone: "(41) 3000-0005", email: "contato@innovatetech.com",
        city: "Curitiba", state: "PR",
        userId: admin.id,
      },
    }),
  ]);

  console.log("✅ Empresas criadas");

  // ===== CONTACTS =====
  const contactData = [
    { name: "João Mendes", email: "joao@techcorp.com.br", phone: "(11) 98888-0001", position: "CTO", companyId: companies[0].id, source: "WEBSITE" as const },
    { name: "Lucia Ferreira", email: "lucia@megastore.com.br", phone: "(11) 98888-0002", position: "Gerente de TI", companyId: companies[1].id, source: "REFERRAL" as const },
    { name: "Roberto Alves", email: "roberto@dataflow.io", phone: "(21) 98888-0003", position: "CEO", companyId: companies[2].id, source: "SOCIAL_MEDIA" as const },
    { name: "Patricia Souza", email: "patricia@cloudsys.com.br", phone: "(31) 98888-0004", position: "Diretora Comercial", companyId: companies[3].id, source: "EMAIL_CAMPAIGN" as const },
    { name: "Andre Martins", email: "andre@innovatetech.com", phone: "(41) 98888-0005", position: "Founder", companyId: companies[4].id, source: "EVENT" as const },
    { name: "Camila Rocha", email: "camila@exemplo.com", phone: "(11) 98888-0006", position: "Marketing Manager", source: "ORGANIC" as const },
    { name: "Diego Nunes", email: "diego@exemplo.com", phone: "(11) 98888-0007", position: "Analista", source: "COLD_CALL" as const },
    { name: "Juliana Costa", email: "juliana@exemplo.com", phone: "(11) 98888-0008", position: "CEO", companyId: companies[0].id, source: "PARTNER" as const },
  ];

  const contacts = await Promise.all(
    contactData.map((c) =>
      prisma.contact.create({
        data: { ...c, userId: admin.id, status: c.source === "COLD_CALL" ? "LEAD" : "ACTIVE" },
      })
    )
  );

  console.log("✅ Contatos criados");

  // ===== TAGS =====
  const tags = await Promise.all([
    prisma.tag.create({ data: { name: "VIP", color: "#F59E0B" } }),
    prisma.tag.create({ data: { name: "Hot Lead", color: "#EF4444" } }),
    prisma.tag.create({ data: { name: "Cliente Recorrente", color: "#10B981" } }),
    prisma.tag.create({ data: { name: "Novo", color: "#3B82F6" } }),
    prisma.tag.create({ data: { name: "Parceiro", color: "#8B5CF6" } }),
  ]);

  // Tag some contacts
  await prisma.tagOnContact.createMany({
    data: [
      { contactId: contacts[0].id, tagId: tags[0].id },
      { contactId: contacts[3].id, tagId: tags[0].id },
      { contactId: contacts[3].id, tagId: tags[2].id },
      { contactId: contacts[4].id, tagId: tags[1].id },
      { contactId: contacts[4].id, tagId: tags[3].id },
      { contactId: contacts[1].id, tagId: tags[4].id },
    ],
  });

  console.log("✅ Tags criadas");

  // ===== LEADS =====
  const leads = await Promise.all([
    prisma.lead.create({
      data: {
        title: "Migração Cloud TechCorp", value: 85000, source: "WEBSITE", score: 75,
        priority: "HIGH", expectedCloseDate: new Date("2026-08-15"),
        userId: users[0].id, contactId: contacts[0].id, companyId: companies[0].id, stageId: stages[3].id,
      },
    }),
    prisma.lead.create({
      data: {
        title: "ERP MegaStore", value: 62000, source: "REFERRAL", score: 60,
        priority: "MEDIUM", expectedCloseDate: new Date("2026-09-01"),
        userId: users[1].id, contactId: contacts[1].id, companyId: companies[1].id, stageId: stages[2].id,
      },
    }),
    prisma.lead.create({
      data: {
        title: "Consultoria DataFlow", value: 48500, source: "SOCIAL_MEDIA", score: 40,
        priority: "MEDIUM", expectedCloseDate: new Date("2026-10-01"),
        userId: users[2].id, contactId: contacts[2].id, companyId: companies[2].id, stageId: stages[1].id,
      },
    }),
    prisma.lead.create({
      data: {
        title: "Infraestrutura CloudSys", value: 120000, source: "EMAIL_CAMPAIGN", score: 90,
        priority: "URGENT", expectedCloseDate: new Date("2026-07-01"),
        userId: users[3].id, contactId: contacts[3].id, companyId: companies[3].id, stageId: stages[4].id,
      },
    }),
    prisma.lead.create({
      data: {
        title: "Site InnovateTech", value: 35000, source: "EVENT", score: 20,
        priority: "LOW", expectedCloseDate: new Date("2026-11-01"),
        userId: admin.id, contactId: contacts[4].id, companyId: companies[4].id, stageId: stages[0].id,
      },
    }),
  ]);

  console.log("✅ Leads criados");

  // ===== DEALS =====
  const now = new Date();
  await Promise.all([
    prisma.deal.create({
      data: {
        title: "Migração Cloud - TechCorp", value: 85000, status: "OPEN", probability: 75,
        expectedCloseDate: new Date("2026-08-15"), userId: users[0].id,
        contactId: contacts[0].id, companyId: companies[0].id, stageId: stages[3].id,
      },
    }),
    prisma.deal.create({
      data: {
        title: "ERP Completo - MegaStore", value: 62000, status: "OPEN", probability: 60,
        expectedCloseDate: new Date("2026-09-01"), userId: users[1].id,
        contactId: contacts[1].id, companyId: companies[1].id, stageId: stages[2].id,
      },
    }),
    prisma.deal.create({
      data: {
        title: "Consultoria - DataFlow", value: 48500, status: "OPEN", probability: 40,
        expectedCloseDate: new Date("2026-10-01"), userId: users[2].id,
        contactId: contacts[2].id, companyId: companies[2].id, stageId: stages[1].id,
      },
    }),
    prisma.deal.create({
      data: {
        title: "Infraestrutura - CloudSys", value: 120000, status: "WON", probability: 100,
        closedDate: new Date("2026-06-10"), userId: users[3].id,
        contactId: contacts[3].id, companyId: companies[3].id, stageId: stages[4].id,
      },
    }),
    prisma.deal.create({
      data: {
        title: "Site Corporativo - InnovateTech", value: 35000, status: "OPEN", probability: 20,
        expectedCloseDate: new Date("2026-11-01"), userId: admin.id,
        contactId: contacts[4].id, companyId: companies[4].id, stageId: stages[0].id,
      },
    }),
  ]);

  console.log("✅ Deals criados");

  // ===== TASKS =====
  await Promise.all([
    prisma.task.create({
      data: { title: "Ligar para TechCorp", description: "Follow-up proposta cloud", status: "TODO", priority: "HIGH", dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 14, 0), category: "CALL", userId: admin.id },
    }),
    prisma.task.create({
      data: { title: "Enviar proposta MegaStore", description: "Proposta ERP completo", status: "TODO", priority: "URGENT", dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 16, 30), category: "EMAIL", userId: users[1].id },
    }),
    prisma.task.create({
      data: { title: "Reunião DataFlow Inc", description: "Apresentação consultoria", status: "TODO", priority: "MEDIUM", dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 10, 0), category: "MEETING", userId: users[2].id },
    }),
    prisma.task.create({
      data: { title: "Follow-up NetSolutions", description: "Ligar para contato", status: "IN_PROGRESS", priority: "LOW", dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 14, 0), category: "FOLLOW_UP", userId: users[3].id },
    }),
    prisma.task.create({
      data: { title: "Demo para InnovateTech", description: "Demonstração do produto", status: "TODO", priority: "HIGH", dueDate: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 9, 0), category: "DEMO", userId: admin.id },
    }),
    prisma.task.create({
      data: { title: "Atualizar pipeline", description: "Revisar estágios do pipeline", status: "DONE", priority: "MEDIUM", category: "OTHER", userId: admin.id, completedAt: new Date() },
    }),
  ]);

  console.log("✅ Tarefas criadas");

  // ===== ACTIVITIES =====
  const activityTypes = ["CALL", "EMAIL", "MEETING", "NOTE"] as const;
  for (let i = 0; i < 15; i++) {
    const daysAgo = Math.floor(Math.random() * 14);
    const type = activityTypes[Math.floor(Math.random() * activityTypes.length)];
    await prisma.activity.create({
      data: {
        type,
        title: `${type === "CALL" ? "Ligação" : type === "EMAIL" ? "Email" : type === "MEETING" ? "Reunião" : "Nota"} #${i + 1}`,
        description: `Atividade de exemplo ${i + 1}`,
        date: new Date(now.getTime() - daysAgo * 86400000),
        duration: Math.floor(Math.random() * 60) + 15,
        userId: [admin, ...users][Math.floor(Math.random() * 5)].id,
        contactId: contacts[Math.floor(Math.random() * contacts.length)].id,
        companyId: companies[Math.floor(Math.random() * companies.length)].id,
      },
    });
  }

  console.log("✅ Atividades criadas");

  // ===== NOTIFICATIONS =====
  await Promise.all([
    prisma.notification.create({
      data: { title: "Negócio Ganho!", message: "Infraestrutura CloudSys - R$ 120.000", type: "DEAL_WON", userId: admin.id },
    }),
    prisma.notification.create({
      data: { title: "Tarefa Pendente", message: "Ligar para TechCorp até hoje 14:00", type: "TASK_DUE", userId: admin.id },
    }),
    prisma.notification.create({
      data: { title: "Nova Mensagem", message: "Ana Silva enviou uma mensagem", type: "MESSAGE_RECEIVED", userId: admin.id },
    }),
  ]);

  console.log("✅ Notificações criadas");

  // ===== MESSAGES =====
  await Promise.all([
    prisma.message.create({ data: { content: "Olá! Tudo bem? Recebi a proposta.", senderId: users[0].id, receiverId: admin.id, isRead: true, createdAt: new Date(Date.now() - 3600000) } }),
    prisma.message.create({ data: { content: "Sim, tudo ótimo! Já dei uma olhada.", senderId: admin.id, receiverId: users[0].id, isRead: true, createdAt: new Date(Date.now() - 3500000) } }),
    prisma.message.create({ data: { content: "Precisamos ajustar o escopo do projeto.", senderId: users[1].id, receiverId: admin.id, isRead: false, createdAt: new Date(Date.now() - 600000) } }),
  ]);

  console.log("✅ Mensagens criadas");

  console.log("");
  console.log("🎉 Seed concluído com sucesso!");
  console.log("📧 Email: admin@crm.com / Senha: 123456");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
