import Image from "next/image";

/** Entrada e telas sem projeto: um quadro de set ocupando a altura toda e o conteúdo ao lado. */
export default function Split({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-1 flex flex-col tela:grid tela:grid-cols-[minmax(0,1.6fr)_minmax(26rem,1fr)] tela:grid-rows-[minmax(0,1fr)] tela:min-h-0">
      <div className="relative flex-1 min-h-28">
        <Image
          src="/FOTOS/trabalhos/ele-nao-foi-embora.jpg"
          alt=""
          fill
          loading="eager"
          sizes="(min-width: 64rem) 62vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="min-w-0 min-h-0 tela:rolagem flex flex-col px-5 py-6 md:px-10 lg:px-14">
        <div className="m-auto w-full max-w-[26rem] flex flex-col gap-4">{children}</div>
      </div>
    </div>
  );
}
