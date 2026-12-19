// Páginas institucionais: Sobre, Privacidade e Termos de Uso.
// Os textos descrevem o que o site faz de verdade (conferido no código). Quando mudar algo
// que trate dados (métricas, avaliações, rota, mapa, painel), atualize a Política de Privacidade.
// Preparadas para revisão jurídica: não afirmam conformidade com a LGPD.

const ATUALIZADO = '18 de dezembro de 2026';

export function paginasLegais({ SITE, esc, wa, layout, topo, rodape, comPousadas = false }) {
  const zap = SITE.whatsapp_contato ? wa(SITE.whatsapp_contato, `Olá! Vim pelo ${SITE.nome}.`) : '';
  const zapPriv = SITE.whatsapp_contato ? wa(SITE.whatsapp_contato, `Olá! Tenho um pedido sobre privacidade no ${SITE.nome}.`) : '';
  const email = (SITE.email_contato || '').trim();
  const contatos = (zapLink) => [
    zapLink ? `<li>WhatsApp: <a href="${zapLink}" target="_blank" rel="noopener">fale com o ${esc(SITE.nome)}</a></li>` : '',
    email ? `<li>E-mail: <a href="mailto:${esc(email)}">${esc(email)}</a></li>` : ''
  ].join('');
  const links = (atual) => `<nav class="legal-nav" aria-label="Páginas do guia">${[['/sobre/', 'Sobre'], ['/privacidade/', 'Privacidade'], ['/termos/', 'Termos de uso']].map(([h, t]) => h === atual ? `<span aria-current="page">${t}</span>` : `<a href="${h}">${t}</a>`).join('')}</nav>`;

  const pagina = (slug, titulo, desc, intro, corpo) => layout({
    title: `${titulo} | ${SITE.nome}`, desc, canonical: `/${slug}/`,
    body: `${topo(true)}
<main id="conteudo" class="legal">
  <div class="wrap legal-in">
    ${links(`/${slug}/`)}
    <h1>${titulo}</h1>
    <p class="legal-data">Atualizado em ${ATUALIZADO}</p>
    <p class="legal-intro">${intro}</p>
    ${corpo}
  </div>
</main>
${rodape()}`
  });

  const sobre = pagina('sobre', `Sobre o ${esc(SITE.nome)}`, `O que é o ${SITE.nome}, como funciona e como falar com a gente.`,
    `O ${esc(SITE.nome)} é um guia de turismo e gastronomia de Martins, no Rio Grande do Norte, feito para quem visita a serra e para quem mora aqui.`, `
    <h2>O que você encontra</h2>
    <ul>
      <li>Passeios e pontos turísticos, com história, fotos, horário de visita, entrada e como chegar.</li>
      <li>${comPousadas ? 'Lugares para comer e para ficar' : 'Lugares para comer e, em breve, para ficar'}, com cardápio, preços, horários, fotos e contato direto.</li>
      <li>Um mapa da cidade e a rota até cada lugar.</li>
    </ul>
    <p>O guia é gratuito para quem visita. Funciona direto no navegador do celular, sem baixar aplicativo e sem criar conta.</p>
    <h2>Como as informações chegam aqui</h2>
    <p>Os textos dos passeios são pesquisados e escritos pelo próprio guia. As informações dos estabelecimentos (cardápio, preços, horários, fotos e contatos) são fornecidas por eles mesmos e podem mudar. Na dúvida, confirme direto com o lugar.</p>
    <p>Os estabelecimentos aparecem no guia por meio de um plano de divulgação. Os passeios e pontos turísticos entram sem nenhum pagamento. As avaliações são deixadas pelos visitantes, passam por moderação e não são pagas nem alteradas por causa de plano.</p>
    <h2>Tem um negócio em Martins?</h2>
    <p>Restaurantes, lanchonetes, cafés, pousadas e outros negócios da cidade podem ter uma página no guia. <a href="/#cadastro">Saiba como participar</a>.</p>
    <h2>Fale com a gente</h2>
    <ul class="legal-contatos">${contatos(zap)}</ul>
    <p>Base: ${esc(SITE.cidade || 'Martins, RN')}.</p>`);

  const privacidade = pagina('privacidade', 'Política de Privacidade', `Quais informações o ${SITE.nome} usa, para quê, onde ficam e como pedir mudanças.`,
    `Esta página explica, de forma simples, quais informações o ${esc(SITE.nome)} usa quando você visita o site, para quê, onde elas ficam e como você pode fazer pedidos sobre elas.`, `
    <h2>Em resumo</h2>
    <ul>
      <li>Você não precisa criar conta nem informar seus dados para usar o guia.</li>
      <li>O guia não usa cookies de propaganda nem ferramentas de rastreamento de outras empresas (como Google Analytics ou pixel do Facebook).</li>
      <li>O guia não vende nem aluga informações de ninguém.</li>
      <li>Sua localização só é usada se você tocar em “Como chegar” e permitir, e não fica guardada pelo guia.</li>
    </ul>

    <h2>1. Contagem de visitas e cliques</h2>
    <p>Para saber quais páginas são úteis e mostrar aos estabelecimentos quantas pessoas viram a página deles, o guia conta acessos e cliques <b>somados por dia</b>. Por exemplo: “12 visitas vindas do Instagram” ou “5 cliques no WhatsApp de um restaurante”.</p>
    <p>Entram nessa soma: a página visitada, de onde veio o acesso (Google, Instagram, link direto…), o tipo de aparelho (celular, computador ou tablet), a cidade aproximada (estimada pela rede, pela Cloudflare) e o botão tocado (WhatsApp, ligar, rota, cardápio, Instagram) ou a palavra buscada no site.</p>
    <p>O guia <b>não guarda</b> o endereço IP, nome ou qualquer código que identifique você ou o seu aparelho, e não usa cookies para isso. Os totais ficam no banco de dados do guia, na Cloudflare, e só o administrador vê os números. Aos estabelecimentos o guia repassa apenas totais da página deles.</p>

    <h2>2. O que fica guardado no seu aparelho</h2>
    <p>O site não cria cookies para quem visita. Ele guarda no próprio navegador apenas preferências e recursos de funcionamento:</p>
    <ul>
      <li><b>Tema claro ou escuro</b>, para lembrar a sua escolha.</li>
      <li><b>Controle da visita</b>, para a contagem acima não somar a mesma visita duas vezes. Some quando você fecha a aba.</li>
      <li><b>Cópia das páginas já abertas</b>, para o site abrir mais rápido e funcionar sem internet.</li>
    </ul>
    <p>Nada disso é enviado para identificar você. Você pode apagar tudo limpando os dados do site nas configurações do navegador.</p>

    <h2>3. Avaliações</h2>
    <p>Se você deixar uma avaliação, o guia guarda o que você escrever: o nome que escolher mostrar, a nota e o comentário. Depois de aprovada na moderação, a avaliação aparece publicamente na página do lugar. Você não precisa usar o nome completo.</p>
    <p>Para evitar spam e avaliações repetidas, o endereço IP do envio é transformado em um código embaralhado; o IP em si não é guardado. O código usado para limitar a quantidade de envios é apagado automaticamente depois de 24 horas. Cada avaliação também guarda um código do mês, que impede o mesmo aparelho de avaliar o mesmo lugar várias vezes no mês.</p>
    <p>Quando chega uma avaliação nova, o guia envia um aviso por e-mail só para o administrador, com a nota, o nome escolhido e o comentário, para que ele possa fazer a moderação. Esse e-mail é enviado pelo serviço <b>Resend</b>. O seu endereço IP não vai no aviso.</p>

    <h2>4. “Como chegar” e localização</h2>
    <p>A sua localização só é usada se você tocar em “Como chegar” e permitir no seu aparelho. Ela é usada naquele momento para calcular o caminho e é enviada, junto com o destino, ao serviço de rotas <b>OSRM</b>, mantido pela comunidade OpenStreetMap (servidores da FOSSGIS, na Alemanha, e do projeto OSRM). O guia não guarda a sua localização. Para evitar abuso do serviço, um código embaralhado do endereço IP é guardado e apagado automaticamente depois de 24 horas.</p>
    <p>Se preferir não permitir, a mesma tela oferece abrir a rota no Google Maps ou no Waze.</p>

    <h2>5. Mapas</h2>
    <p>As imagens dos mapas são carregadas diretamente dos servidores do OpenStreetMap. Como em qualquer site que você abre, esse serviço recebe o endereço IP do seu aparelho para enviar as imagens.</p>
    <p>A previsão do tempo mostrada em algumas páginas vem do serviço <b>Open-Meteo</b>. Quem consulta esse serviço é o servidor do guia, a cada 30 minutos; nenhum dado do visitante é enviado a ele.</p>

    <h2>6. Links para outros serviços</h2>
    <p>Quando você toca em WhatsApp, ligar, Instagram, Google Maps ou Waze, você sai do guia e passa a usar esse serviço, que segue as próprias regras de privacidade. A mensagem do WhatsApp já vem escrita, e você pode mudar antes de enviar. A conversa acontece direto entre você e o estabelecimento; o guia não tem acesso a ela.</p>

    <h2>7. Onde o guia funciona</h2>
    <p>O site, as funções do servidor e o banco de dados ficam na <b>Cloudflare</b>. O código e o conteúdo público das páginas ficam no <b>GitHub</b>. Como toda hospedagem, a Cloudflare processa os acessos para o site funcionar e se proteger de ataques, conforme as políticas dela.</p>

    <h2>8. Estabelecimentos parceiros</h2>
    <p>As informações publicadas sobre cada estabelecimento (nome, endereço, horários, cardápio, preços, fotos e contatos comerciais) são fornecidas pelo próprio estabelecimento. Os dados do plano e dos pagamentos ficam numa área administrativa restrita, que só o administrador do guia acessa.</p>

    <h2>9. Por quanto tempo</h2>
    <ul>
      <li>Códigos de controle de spam e de uso da rota: apagados automaticamente depois de 24 horas.</li>
      <li>Avaliações: ficam enquanto estiverem publicadas, até serem removidas pela moderação ou a seu pedido.</li>
      <li>Contagem de visitas e cliques: totais diários sem identificação, sem exclusão automática.</li>
    </ul>

    <h2>10. Seus pedidos</h2>
    <p>Você pode pedir, conforme o caso:</p>
    <ul>
      <li>para saber quais informações sobre você o guia tem;</li>
      <li>a correção de alguma informação;</li>
      <li>a exclusão de uma avaliação sua;</li>
      <li>informações sobre com quem algo é compartilhado.</li>
    </ul>
    <p>Como o guia não pede cadastro, na maioria das vezes ele não tem como ligar alguma informação a você. As avaliações são o caso principal. Para confirmar que o pedido é seu, podemos perguntar o nome usado e o texto da avaliação. Alguns registros podem ser mantidos quando a lei exigir.</p>
    <ul class="legal-contatos">${contatos(zapPriv)}</ul>

    <h2>11. Mudanças</h2>
    <p>Se o guia passar a usar alguma informação de outro jeito, esta página será atualizada antes, com a nova data no topo.</p>`);

  const termos = pagina('termos', 'Termos de Uso', `As regras de uso do ${SITE.nome} para visitantes e avaliações.`,
    `Ao usar o ${esc(SITE.nome)}, você concorda com estas regras simples. Elas existem para o guia ser útil e confiável para todo mundo.`, `
    <h2>1. O que é o guia</h2>
    <p>O ${esc(SITE.nome)} é um site informativo sobre Martins (RN): passeios, lugares para comer e ficar, mapa e rotas. O uso é gratuito para visitantes e não exige cadastro.</p>

    <h2>2. Informações dos estabelecimentos</h2>
    <p>Cardápios, preços, horários, fotos, comodidades e contatos são informados pelos próprios estabelecimentos e podem mudar sem aviso. Antes de sair de casa, principalmente em feriados e eventos, confirme direto com o lugar.</p>

    <h2>3. Divulgação paga e transparência</h2>
    <p>Os estabelecimentos (restaurantes, lanchonetes, cafés, pousadas e outros negócios) aparecem no guia por meio de um plano de divulgação pago. Os passeios e pontos turísticos são incluídos pelo guia, sem pagamento. As avaliações dos visitantes não são vendidas, compradas nem alteradas por causa de plano.</p>

    <h2>4. Reservas, pedidos e pagamentos</h2>
    <p>O guia não faz reservas, não recebe pedidos e não intermedeia pagamentos. Tudo isso é combinado direto entre você e o estabelecimento, pelo contato da página. Preço, disponibilidade, entrega e atendimento são de responsabilidade do estabelecimento.</p>

    <h2>5. Passeios, trilhas e rotas</h2>
    <p>As informações dos passeios ajudam no planejamento, mas as condições podem mudar (chuva, trilhas, acesso a cavernas, horários de visita). Siga a sinalização, as orientações dos responsáveis por cada local e, quando indicado, vá com guia. Cada visitante é responsável pela própria segurança.</p>
    <p>As rotas e distâncias são calculadas por serviços externos de mapas e podem ter imprecisões. Confira a sinalização das estradas.</p>

    <h2>6. Avaliações</h2>
    <p>As avaliações devem contar uma experiência real no lugar avaliado. Elas passam por moderação antes de aparecer, e podem ser recusadas ou removidas se tiverem:</p>
    <ul>
      <li>ofensas, discriminação ou ameaças;</li>
      <li>dados pessoais de outras pessoas (telefone, endereço, documentos);</li>
      <li>propaganda, links ou conteúdo sem relação com o lugar;</li>
      <li>informações sabidamente falsas.</li>
    </ul>
    <p>Ao enviar uma avaliação, você autoriza a publicação do nome que escolheu, da nota e do comentário na página do lugar.</p>

    <h2>7. Textos e fotos</h2>
    <p>Os textos do guia são próprios. As fotos dos estabelecimentos são fornecidas por eles; as demais têm o crédito indicado quando necessário. Se você é dono de algum conteúdo publicado e quer que ele seja corrigido ou retirado, fale com a gente.</p>

    <h2>8. Privacidade</h2>
    <p>Como o guia usa informações está explicado na <a href="/privacidade/">Política de Privacidade</a>.</p>

    <h2>9. Contato</h2>
    <ul class="legal-contatos">${contatos(zap)}</ul>`);

  return { sobre, privacidade, termos };
}
