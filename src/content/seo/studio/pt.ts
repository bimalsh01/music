import type { StudioPages } from "./types";

const privacy = "Sua música nunca sai do seu aparelho: ela é lida, analisada e tocada dentro do navegador, e nada é enviado.";

export const pt: StudioPages = {
  slower: {
    title: "Desacelerar Música – Deixe a Música Mais Lenta sem Mudar o Tom",
    description: "Desacelere qualquer música até 50% sem mudar o tom, repita o trecho difícil e toque junto vendo os acordes. Grátis, e a música fica no seu aparelho.",
    blocks: [
      { h2: "Desacelerar uma música sem mudar o tom", p: ["Solte um MP3, WAV ou M4A e toque a música de **50% a 125%** da velocidade original, em passos de 5%. O tom continua o mesmo, só fica mais lento. Você pode mudar a velocidade com a música tocando.", privacy] },
      { h2: "Repita o trecho que você está aprendendo", list: ["Arraste sobre a onda ou use **Marcar A** e **Marcar B** para repetir um trecho.", "Ligue a **contagem** para ouvir um compasso de cliques antes de cada repetição.", "Toque devagar e aumente a velocidade aos poucos até chegar a 100%."], ordered: true },
      { h2: "Veja os acordes e toque junto", p: ["O estúdio também encontra os acordes, o tom e o andamento e mostra a forma do acorde atual e do próximo. Para mudar o tom em vez da velocidade, use [mudar o tom da música](pitch). Em **Tocar junto**, o microfone escuta você e marca cada troca como certa, acorde errado, atrasada ou perdida."] },
    ],
    faq: [
      { q: "Como desacelerar uma música sem mudar o tom?", a: "Carregue a música aqui e baixe a Velocidade para menos de 100%. O som é esticado no tempo, mas cada nota mantém a mesma altura." },
      { q: "Minha música é enviada para algum lugar?", a: "Não. O arquivo é lido e tocado dentro do seu navegador, no seu próprio aparelho." },
      { q: "Quão lenta a música pode ficar?", a: "Até 50% da velocidade original, e até 125% para cima, em passos de 5%." },
    ],
  },
  pitch: {
    title: "Mudar o Tom da Música – Troque o Tom sem Mudar a Velocidade",
    description: "Mude o tom de qualquer música em até 6 semitons para cima ou para baixo sem mudar a velocidade, com os acordes e o capotraste ajustados para você.",
    blocks: [
      { h2: "Mudar o tom de uma música", p: ["Carregue uma música e use **+1** ou **−1** para subir ou descer meio tom, até **6 semitons**. O andamento continua igual. É o jeito mais rápido de levar a música para um tom que caiba na sua voz.", privacy] },
      { h2: "Os acordes acompanham o novo tom", p: ["Quando você muda o tom, os nomes dos acordes e as formas no braço mudam junto. O estúdio também sugere o **capotraste mais fácil**, aquele que deixa você tocar com formas abertas como C, G, D, A, E, Am, Em e Dm. Para deixar a música mais lenta, use [desacelerar música](slower)."] },
    ],
    faq: [
      { q: "Como mudar o tom de uma música?", a: "Carregue a música e use o controle Tom. Cada passo sobe ou desce a música inteira em meio tom, sem mudar a velocidade." },
      { q: "Mudar o tom muda a velocidade?", a: "Não. Tom e velocidade são controles separados." },
      { q: "A música é enviada?", a: "Não. Tudo acontece no seu navegador, no seu aparelho." },
    ],
  },
  identifier: {
    title: "Identificar Acordes – Descubra os Acordes de Qualquer Música",
    description: "Solte uma música para ver os acordes maiores e menores numa linha do tempo, com as formas no violão, o tom e o andamento. Grátis e sem enviar nada.",
    blocks: [
      { h2: "Descubra os acordes de uma música", p: ["Solte uma gravação e o estúdio escuta no seu navegador e escreve os acordes numa linha do tempo, no ritmo da música. Ele reconhece os **24 acordes maiores e menores** e mostra a forma de cada um. Acordes com menos certeza aparecem tracejados.", privacy] },
      { h2: "Corrija um acorde com dois toques", list: ["Toque no acorde na linha do tempo.", "Escolha o acorde certo ou mova o início em um tempo.", "Toque em **Pronto**. A correção fica salva para essa música neste aparelho."], ordered: true, after: ["Para saber só o tom, use [descobrir o tom da música](keyfinder)."] },
    ],
    faq: [
      { q: "Dá para descobrir os acordes a partir de um arquivo de áudio?", a: "Sim. Carregue um MP3, WAV ou M4A e os acordes aparecem em poucos segundos, com a forma de cada um." },
      { q: "Quais acordes ele reconhece?", a: "Os 12 acordes maiores e os 12 menores. Acordes com sétima aparecem como o maior ou menor mais próximo." },
      { q: "Usa inteligência artificial?", a: "Não. Usa processamento de sinal simples que roda no seu navegador, e a música fica no seu aparelho." },
    ],
  },
  keyfinder: {
    title: "Descobrir o Tom da Música – Em Que Tom Está Esta Música?",
    description: "Solte qualquer música para descobrir o tom, o andamento (BPM) e os acordes, e depois mude o tom ou deixe mais lenta. Tudo no navegador, sem enviar nada.",
    blocks: [
      { h2: "Descubra o tom de uma música", p: ["Carregue uma música e o tom aparece no topo, por exemplo **Sol maior** ou **Lá menor**, junto com o **BPM** e os acordes. Saber o tom mostra quais acordes esperar e qual escala usar num solo.", privacy] },
      { h2: "Como o tom é encontrado", p: ["O estúdio encontra os acordes e quanto tempo cada um dura. O tom é aquele cujos acordes combinam melhor com a música, com peso extra no acorde para onde a música sempre volta. Para mudar o tom, use [mudar o tom da música](pitch)."] },
    ],
    faq: [
      { q: "Como descubro o tom de uma música?", a: "Carregue a música aqui. Em poucos segundos o tom aparece no topo, com o andamento e os acordes." },
      { q: "Ele diferencia maior de menor?", a: "Sim. Ele olha quais acordes a música usa e onde ela começa e termina." },
      { q: "A música vai para um servidor?", a: "Não. Tudo é calculado no seu navegador." },
    ],
  },
};
