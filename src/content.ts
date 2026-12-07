import type { Phase, Stage } from "./domain";
export const content: Record<
  Phase,
  {
    eyebrow: string;
    title: string;
    description: string;
    heading: string;
    body: string;
    fact: string;
    prompts: string[];
  }
> = {
  pre: {
    eyebrow: "O COMEÇO DA SUA JORNADA",
    title: "Um passo de cada vez.",
    description:
      "Conheça seu corpo, organize o tratamento e encontre espaço para o que você sente.",
    heading: "Seu corpo, mais perto de você",
    body: "Explore uma representação do útero e dos ovários. Toque nas estruturas para conhecer o papel de cada uma na preparação e no tratamento.",
    fact: "O endométrio é o revestimento interno do útero. Seu acompanhamento é uma das partes do preparo para a transferência.",
    prompts: [
      "Como estou me sentindo?",
      "O que quero perguntar na consulta?",
      "Quais são os próximos passos?",
    ],
  },
  pregnancy: {
    eyebrow: "NOVAS DESCOBERTAS",
    title: "Crescendo, juntos.",
    description:
      "Um lugar para acompanhar sua gravidez e guardar as pequenas descobertas do caminho.",
    heading: "Uma nova perspectiva do desenvolvimento",
    body: "Esta cena é um estudo visual esquemático. Os modelos anatômicos por semana serão produzidos e revisados em uma próxima entrega.",
    fact: "A idade gestacional é contada em semanas e dias. Na FIV, a equipe calcula essa idade considerando a data da transferência e a idade do embrião.",
    prompts: [
      "Como meu corpo está mudando?",
      "O que quero levar à próxima consulta?",
      "Que descoberta quero guardar hoje?",
    ],
  },
  baby: {
    eyebrow: "UM NOVO CAPÍTULO",
    title: "Pequenos momentos. Grandes elos.",
    description:
      "Mamadas, soninhos, cuidados e carinho. A rotina de vocês encontra um lugar aqui.",
    heading: "Cada dia é um primeiro encontro",
    body: "Acompanhe a rotina com registros simples. O histórico ajuda a conversar com a equipe de saúde e a dividir os cuidados.",
    fact: "O registro das mamadas e fraldas pode ajudar a descrever a rotina ao pediatra. As necessidades de cada bebê devem ser avaliadas individualmente.",
    prompts: [
      "Como foi a última mamada?",
      "Como estou no meu pós-parto?",
      "O que queremos perguntar ao pediatra?",
    ],
  },
};
export const stageInfo: Record<Stage, { title: string; text: string }> = {
  preparation: {
    title: "Comece pelo seu momento",
    text: "Escolha a etapa que corresponde ao seu tratamento. Você pode atualizar as datas quando a clínica confirmar os próximos passos.",
  },
  stimulation: {
    title: "Conhecendo os folículos",
    text: "Durante a estimulação, a equipe acompanha o crescimento dos folículos com exames. A cena ilustra o processo e não reproduz seus ovários.",
  },
  endometrium: {
    title: "Um olhar para o endométrio",
    text: "Registre as medidas e orientações recebidas nos exames. A avaliação do preparo depende da equipe e do protocolo individual.",
  },
  transfer: {
    title: "O dia da transferência",
    text: "Guarde a data e o estágio do embrião informados pela clínica. Esses dados contextualizam a contagem dos próximos dias.",
  },
  waiting: {
    title: "Um dia de cada vez, até o beta",
    text: "Sintomas ou ausência deles não confirmam implantação ou gravidez. As medicações também podem causar sensações. Siga a data do beta e as orientações da sua equipe.",
  },
};
