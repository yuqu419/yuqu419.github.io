(() => {
  // ns-hugo-imp:/home/yu419/blog/my-blog/themes/FixIt/assets/js/core/event-bus.ts
  var TypedEventBus = class {
    #target = document;
    on(event, handler) {
      this.#target.addEventListener(event, handler);
    }
    off(event, handler) {
      this.#target.removeEventListener(event, handler);
    }
    emit(event, ...args) {
      const detail = args[0];
      this.#target.dispatchEvent(
        detail !== void 0 ? new CustomEvent(event, { detail }) : new CustomEvent(event)
      );
    }
  };
  var eventBus = new TypedEventBus();

  // <stdin>
  function bootstrapMathJax() {
    const params = window.config.mathjax || {};
    const loadMathJax = () => {
      const script = document.createElement("script");
      script.src = params.cdn || "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js";
      script.async = true;
      document.head.appendChild(script);
    };
    const configureMathJax = () => {
      window.MathJax = {
        tex: {
          displayMath: [["\\[", "\\]"], ["$$", "$$"]],
          inlineMath: [["\\(", "\\)"], ["$", "$"]],
          packages: {
            ...params.packages
          },
          macros: {
            // make \KaTeX command work in MathJax
            KaTeX: "{K\\kern-.325em\\raise.21em{\\scriptstyle{A}}\\kern-.17em\\TeX}",
            ...params.macros
          },
          ...params.tex
        },
        loader: {
          ...params.loader,
          failed(error) {
            console.error(`MathJax(${error.package || "?"}): ${error.message}`);
          }
        },
        options: {
          processHtmlClass: "content",
          ...params.options
        }
      };
    };
    loadMathJax();
    configureMathJax();
  }
  function initMathJax(el) {
    const elements = el ? [el] : void 0;
    if (window.MathJax?.typesetPromise) {
      window.MathJax.typesetPromise(elements).then(() => {
      }).catch((err) => console.warn(err.message));
    }
  }
  document.addEventListener("DOMContentLoaded", () => {
    bootstrapMathJax();
    eventBus.on("fixit:content-decrypted", ({ detail }) => {
      initMathJax(detail.target);
    });
  });
})();
//# sourceMappingURL=mathjax.js.map
