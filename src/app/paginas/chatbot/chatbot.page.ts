import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonFooter,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonSpinner
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { ApiService } from '../../servicios/api';

interface RecomendacionChatbot {
  nombre_personaje: string;
  clase_recomendada: string;
  raza_especie_recomendada: string;
  trasfondo_generado: string;
  motivo: string;
  nivel?: number;
}

interface MensajeChatbot {
  autor: 'bot' | 'usuario' | 'sistema';
  texto?: string;
  tipo: 'texto' | 'resultado' | 'opciones' | 'opciones_consulta';
  recomendacion?: RecomendacionChatbot;
}

interface PreguntaChatbot {
  campo: 'nombrePersonaje' | 'estiloCombate' | 'personalidad' | 'preferencia' | 'atributo';
  pregunta: string;
  placeholder: string;
}

interface PerfilResumen {
  nick: string;
}

type ModoCronista = 'inicio' | 'crear_personaje' | 'consulta_dnd';

@Component({
  selector: 'app-chatbot',
  templateUrl: './chatbot.page.html',
  styleUrls: ['./chatbot.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonFooter,
    IonItem,
    IonInput,
    IonButton,
    IonText,
    IonSpinner
  ]
})
export class ChatbotPage implements OnInit {
  @ViewChild(IonContent) contenidoPagina?: IonContent;

  nickUsuario = 'aventurero';
  modo: ModoCronista = 'inicio';

  preguntas: PreguntaChatbot[] = [
    {
      campo: 'nombrePersonaje',
      pregunta: 'Entonces abramos un pergamino en blanco. Dime, ¿cómo se llamará tu personaje?',
      placeholder: 'Ejemplo: Pandora'
    },
    {
      campo: 'estiloCombate',
      pregunta: 'Bien... el nombre ya ha sido escrito. Ahora dime, ¿cómo lucha tu aventurero cuando la oscuridad se acerca?',
      placeholder: 'Ejemplo: atacar con magia, pelear cuerpo a cuerpo, proteger aliados...'
    },
    {
      campo: 'personalidad',
      pregunta: 'Todo héroe carga una llama interior. ¿Qué personalidad tendrá tu personaje?',
      placeholder: 'Ejemplo: valiente, serio, misterioso, sentimental, caótico...'
    },
    {
      campo: 'preferencia',
      pregunta: 'Cuando el destino lo ponga a prueba, ¿preferirá magia, armas, apoyo, sigilo o una mezcla de caminos?',
      placeholder: 'Ejemplo: algo de magia, pero también atacar con los puños...'
    },
    {
      campo: 'atributo',
      pregunta: 'Última pregunta, aventurero. ¿Qué virtud dominará su leyenda: fuerza, resistencia, agilidad, inteligencia, sabiduria o carisma?',
      placeholder: 'Ejemplo: ágil y diestro'
    }
  ];

  indicePregunta = 0;
  respuestaActual = '';

  nombrePersonaje = '';
  estiloCombate = '';
  personalidad = '';
  preferencia = '';
  atributo = '';

  mensajes: MensajeChatbot[] = [];

  generando = false;
  consultando = false;
  creando = false;
  error = '';

  sesionId: string | null = null;
  recomendacion: RecomendacionChatbot | null = null;

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.cargarNickUsuario();
    this.iniciarConversacion();
  }

  async cargarNickUsuario() {
    try {
      const respuesta = await this.apiService.post<{ perfil: PerfilResumen }>(
        'ms-perfil',
        { accion: 'obtener_mi_perfil' }
      );

      this.nickUsuario = respuesta.perfil?.nick ?? 'aventurero';
    } catch {
      this.nickUsuario = 'aventurero';
    }
  }

  iniciarConversacion() {
    this.modo = 'inicio';
    this.indicePregunta = 0;
    this.respuestaActual = '';

    this.nombrePersonaje = '';
    this.estiloCombate = '';
    this.personalidad = '';
    this.preferencia = '';
    this.atributo = '';

    this.error = '';
    this.sesionId = null;
    this.recomendacion = null;
    this.generando = false;
    this.consultando = false;
    this.creando = false;

    this.mensajes = [
      {
        autor: 'bot',
        tipo: 'texto',
        texto: `Saludos, ${this.nickUsuario}. Soy El Cronista, guardián de relatos, dados y destinos. Dime, ¿buscas forjar un nuevo personaje o necesitas consejo sobre el mundo de DnD?`
      },
      {
        autor: 'bot',
        tipo: 'opciones'
      }
    ];

    this.scrollAlFinal();
  }

  iniciarCreacionPersonaje() {
    this.modo = 'crear_personaje';
    this.indicePregunta = 0;
    this.respuestaActual = '';
    this.error = '';
    this.recomendacion = null;
    this.sesionId = null;

    this.mensajes.push({
      autor: 'usuario',
      tipo: 'texto',
      texto: 'Quiero crear un personaje.'
    });

    setTimeout(() => {
      this.mensajes.push({
        autor: 'bot',
        tipo: 'texto',
        texto: this.preguntas[0].pregunta
      });

      this.scrollAlFinal();
    }, 350);

    this.scrollAlFinal();
  }

  iniciarConsultaDnd() {
    this.modo = 'consulta_dnd';
    this.respuestaActual = '';
    this.error = '';

    this.mensajes.push({
      autor: 'usuario',
      tipo: 'texto',
      texto: 'Necesito consejo sobre DnD.'
    });

    this.mensajes.push({
      autor: 'bot',
      tipo: 'texto',
      texto: 'Entonces habla, viajero. Puedes preguntarme sobre razas, clases, mundos, campañas, criaturas, objetos, reglas o ideas de homebrew. Mi saber no cruza más allá de las tierras de DnD.'
    });

    this.scrollAlFinal();
  }

  hacerOtraConsulta() {
    this.modo = 'consulta_dnd';
    this.recomendacion = null;
    this.sesionId = null;
    this.error = '';
    this.respuestaActual = '';

    this.mensajes.push({
      autor: 'usuario',
      tipo: 'texto',
      texto: 'Haré otra consulta.'
    });

    this.mensajes.push({
      autor: 'bot',
      tipo: 'texto',
      texto: 'Adelante, viajero. Formula tu nueva duda y El Cronista abrirá otro tomo.'
    });

    this.scrollAlFinal();
  }

  volverAlInicio() {
    this.mensajes.push({
      autor: 'usuario',
      tipo: 'texto',
      texto: 'Volvamos al inicio.'
    });

    setTimeout(() => {
      this.iniciarConversacion();
    }, 300);
  }

  async enviarRespuesta() {
    const texto = this.respuestaActual.trim();

    if (!texto || this.generando || this.creando || this.recomendacion) {
      return;
    }

    if (this.modo === 'inicio') {
      return;
    }

    if (this.modo === 'consulta_dnd') {
      this.mensajes.push({
        autor: 'usuario',
        tipo: 'texto',
        texto
      });

      this.respuestaActual = '';

      await this.responderConsultaDnd(texto);

      this.scrollAlFinal();
      return;
    }

    const preguntaActual = this.preguntas[this.indicePregunta];

    this.mensajes.push({
      autor: 'usuario',
      tipo: 'texto',
      texto
    });

    this.guardarRespuesta(preguntaActual.campo, texto);
    this.respuestaActual = '';

    if (this.indicePregunta < this.preguntas.length - 1) {
      this.indicePregunta++;

      setTimeout(() => {
        this.mensajes.push({
          autor: 'bot',
          tipo: 'texto',
          texto: this.preguntas[this.indicePregunta].pregunta
        });

        this.scrollAlFinal();
      }, 400);
    } else {
      await this.generarRecomendacion();
    }

    this.scrollAlFinal();
  }

  guardarRespuesta(campo: PreguntaChatbot['campo'], texto: string) {
    if (campo === 'nombrePersonaje') {
      this.nombrePersonaje = texto;
    }

    if (campo === 'estiloCombate') {
      this.estiloCombate = texto;
    }

    if (campo === 'personalidad') {
      this.personalidad = texto;
    }

    if (campo === 'preferencia') {
      this.preferencia = texto;
    }

    if (campo === 'atributo') {
      this.atributo = texto;
    }
  }
  async responderConsultaDnd(pregunta: string) {
    this.error = '';
    this.consultando = true;

    this.mensajes.push({
      autor: 'bot',
      tipo: 'texto',
      texto: 'El Cronista abre sus tomos y escucha el eco de los dados...'
    });

    this.scrollAlFinal();

    try {
      const respuesta = await this.apiService.post<{ respuesta: string }>(
        'ms-chatbot-ia',
        {
          accion: 'consulta_dnd',
          pregunta
        }
      );

      this.mensajes.push({
        autor: 'bot',
        tipo: 'texto',
        texto: respuesta.respuesta
      });

      this.mensajes.push({
        autor: 'bot',
        tipo: 'opciones_consulta'
      });
    } catch (error: any) {
      this.error = error.message ?? 'El Cronista no pudo responder la consulta.';

      this.mensajes.push({
        autor: 'bot',
        tipo: 'texto',
        texto: 'Los tomos guardan silencio por ahora. Intenta formular tu consulta nuevamente.'
      });

      this.mensajes.push({
        autor: 'bot',
        tipo: 'opciones_consulta'
      });
    } finally {
      this.consultando = false;
      this.scrollAlFinal();
    }
  }

  async generarRecomendacion() {
    this.error = '';
    this.generando = true;

    this.mensajes.push({
      autor: 'bot',
      tipo: 'texto',
      texto: 'Bien. Guarda silencio un instante... El Cronista consultará los antiguos tomos de La Forja.'
    });

    this.scrollAlFinal();

    try {
      const respuesta: any = await this.apiService.post(
        'ms-chatbot-ia',
        {
          accion: 'generar_recomendacion',
          nombre_personaje: this.nombrePersonaje,
          respuestas: [
            {
              pregunta_clave: 'estilo_combate',
              respuesta: this.estiloCombate
            },
            {
              pregunta_clave: 'personalidad',
              respuesta: this.personalidad
            },
            {
              pregunta_clave: 'preferencia',
              respuesta: this.preferencia
            },
            {
              pregunta_clave: 'atributo',
              respuesta: this.atributo
            }
          ]
        }
      );

      const sesion = respuesta.sesion;
      const recomendacion = respuesta.recomendacion;

      this.sesionId = sesion?.id ?? respuesta.sesion_id ?? null;

      this.recomendacion = {
        nombre_personaje:
          recomendacion?.nombre_personaje ??
          sesion?.nombre_personaje ??
          this.nombrePersonaje,

        clase_recomendada:
          recomendacion?.clase_recomendada ??
          sesion?.clase_recomendada ??
          respuesta.clase_recomendada ??
          '',

        raza_especie_recomendada:
          recomendacion?.raza_especie_recomendada ??
          sesion?.raza_especie_recomendada ??
          respuesta.raza_especie_recomendada ??
          '',

        trasfondo_generado:
          recomendacion?.trasfondo_generado ??
          sesion?.trasfondo_generado ??
          respuesta.trasfondo_generado ??
          '',

        motivo:
          recomendacion?.motivo ??
          sesion?.motivo ??
          respuesta.motivo ??
          '',

        nivel: recomendacion?.nivel ?? respuesta.nivel ?? 1
      };

      this.mensajes.push({
        autor: 'bot',
        tipo: 'texto',
        texto: 'He leído los hilos de tu destino. Esta es la senda que los dados parecen susurrar.'
      });

      this.mensajes.push({
        autor: 'bot',
        tipo: 'resultado',
        recomendacion: this.recomendacion
      });
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo generar la recomendación.';

      this.mensajes.push({
        autor: 'bot',
        tipo: 'texto',
        texto: 'Hubo un problema al generar la recomendación. Puedes intentarlo nuevamente.'
      });
    } finally {
      this.generando = false;
      this.scrollAlFinal();
    }
  }

  async crearPersonajeDesdeChatbot() {
    this.error = '';

    if (!this.sesionId) {
      this.error = 'No hay una sesión válida del chatbot para crear el personaje.';
      return;
    }

    try {
      this.creando = true;

      const respuesta = await this.apiService.post<{ personaje_id: string }>(
        'ms-personaje',
        {
          accion: 'crear_desde_chatbot',
          sesion_id: this.sesionId,
          imagen_url: null
        }
      );

      await this.router.navigate(['/tabs/personaje', respuesta.personaje_id]);
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo crear el personaje desde el chatbot.';
    } finally {
      this.creando = false;
    }
  }

  obtenerPlaceholder(): string {
    if (this.modo === 'inicio') {
      return 'Elige una opción para comenzar...';
    }

    if (this.recomendacion) {
      return 'Crea el personaje o comienza de nuevo...';
    }

    if (this.modo === 'consulta_dnd') {
      return 'Pregunta algo sobre DnD...';
    }

    return this.preguntas[this.indicePregunta]?.placeholder ?? 'Escribe tu respuesta...';
  }

  puedeEscribir(): boolean {
    return (
      !this.generando &&
      !this.consultando &&
      !this.creando &&
      !this.recomendacion &&
      this.modo !== 'inicio'
    );
  }

  private scrollAlFinal() {
    setTimeout(() => {
      this.contenidoPagina?.scrollToBottom(300);
    }, 100);
  }
}